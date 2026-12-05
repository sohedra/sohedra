import {
	getMaxIndex,
	getMinIndex,
	getNextIndex,
	isIndexOutOfBounds,
	isToEndKey,
	isVerticalKey,
} from "../collection/index.js";
import {
	type AnyPlatformEvent,
	createChangeEventDetails,
	type KeyInput,
	type PlatformEvent,
	type PlatformTypes,
	REASONS,
	type Scheduler,
	watch,
} from "../kernel/index.js";
import type {
	HighlightInput,
	ListFocus,
	ListItemLeaveSource,
	ListKeyResult,
	ListNavigationProps,
	ListPopupKeySource,
	ListPopupView,
} from "./list-types.js";

/** What a list's navigation is given once. */
export interface ListNavigationDeps<T extends PlatformTypes = PlatformTypes> {
	/** The popup the list belongs to: the component's store. */
	readonly popup: ListPopupView<T>;
	/** The platform's scheduler: an opening's first highlight waits for the items. */
	readonly scheduler: Scheduler;
	/** How the platform moves focus to an item and brings it into view. */
	readonly focus: ListFocus<T>;
}

const NOTHING: ListKeyResult = { stop: false };

// The bookkeeping the intents and the lifetime share. Nothing renders it.
interface ListCursor {
	// TODO(refactor): this index beside the popup's `activeIndex` is two indexes for one highlight;
	// they merge into one the store owns, with the rules "an opening starts fresh" and "the
	// component may refuse a move", once Menu and Combobox share this navigation.
	/** The index navigation is at; `-1` for none. */
	index: number;
	/** The key that opened the list, until its first highlight. */
	key: string | null;
	/** Whether the last input was a pointer (scrolling into view only follows the keyboard). */
	pointerModality: boolean;
	/** Whether the next focus move happens now instead of on the next frame. */
	forceSyncFocus: boolean;
	/** Whether the next focus move scrolls the item into view whatever the input. */
	forceScrollIntoView: boolean;
	/** Whether this opening highlights an item: by the opening's input (`auto`), or always. */
	focusItemOnOpen: boolean | "auto";
	/** Cancels the item focus the platform has queued. */
	cancelQueuedFocus: (() => void) | null;
}

// `aria-disabled` items stay reachable: the list names no disabled indices of its own.
const NO_DISABLED_INDICES: readonly number[] = Object.freeze([]);

/**
 * The keyboard and pointer model of a vertical list inside a popup: which item arrows, Home, End
 * and hovering highlight, what the trigger's keys open, the first highlight on opening, and when
 * focus follows the highlight. Its intents decide, report the highlight to the popup and open or
 * close through it; the platform applies the focus target a key returns, and moves focus through
 * the `focus` it gives in the deps.
 */
export class ListNavigation<T extends PlatformTypes = PlatformTypes> {
	readonly #props: () => ListNavigationProps;
	readonly #popup: ListPopupView<T>;
	readonly #scheduler: Scheduler;
	readonly #focus: ListFocus<T>;
	readonly #cursor: ListCursor;
	// Bookkeeping nothing renders: the open and mounted values the last update settled on, the
	// pending first highlight and the deferred focus.
	#previousOpen = false;
	#previousMounted = false;
	#cancelPopulateWait: (() => void) | null = null;
	#cancelFocusFrame: (() => void) | null = null;

	/** Whether the navigation answers keys and the pointer. */
	readonly enabled: boolean = $derived.by(() => this.#props().enabled ?? true);

	/** Pure: reads the props once, for the cursor. */
	constructor(props: () => ListNavigationProps, deps: ListNavigationDeps<T>) {
		this.#props = props;
		this.#popup = deps.popup;
		this.#scheduler = deps.scheduler;
		this.#focus = deps.focus;
		this.#cursor = {
			index: props().selectedIndex ?? -1,
			key: null,
			pointerModality: true,
			forceSyncFocus: false,
			forceScrollIntoView: false,
			focusItemOnOpen: "auto",
			cancelQueuedFocus: null,
		};
	}

	// Reports the cursor to the popup, with the input that moved it.
	#navigate(input: HighlightInput, event: AnyPlatformEvent<T> | undefined): void {
		const index = this.#cursor.index;
		this.#popup.navigate(index === -1 ? null : index, input, event);
	}

	/** The trigger itself took focus while the list is open: the highlight is cleared. */
	triggerFocus = (event: AnyPlatformEvent<T>): void => {
		if (this.enabled && this.#popup.open) {
			this.#cursor.index = -1;
			this.#navigate(undefined, event);
		}
	};

	/**
	 * A pointer went down on, or entered, the trigger: `virtualPress` is a press a screen reader
	 * made, which highlights an item on opening.
	 */
	triggerPointer = (virtualPress: boolean): void => {
		if (this.enabled) {
			this.#cursor.focusItemOnOpen = virtualPress ? true : "auto";
		}
	};

	/** A mouse press or click on the trigger: a virtual click highlights an item on opening. */
	triggerMouse = (virtualClick: boolean): void => {
		if (this.enabled && virtualClick) {
			this.#cursor.focusItemOnOpen = true;
		}
	};

	// The item at `index` took focus, or the pointer moved over it: it becomes the highlight.
	#itemActivated(index: number, input: HighlightInput, event: AnyPlatformEvent<T>): void {
		if (!this.#popup.open) {
			return;
		}
		if (index !== -1 && (this.#cursor.index !== index || this.#popup.activeIndex !== index)) {
			this.#cursor.index = index;
			this.#navigate(input, event);
		}
	}

	/** The item at `index` took focus. */
	itemFocus = (index: number, event: AnyPlatformEvent<T>): void => {
		if (this.enabled) {
			this.#cursor.forceSyncFocus = true;
			this.#itemActivated(index, undefined, event);
		}
	};

	/** The pointer moved over the item at `index`. */
	itemPointerMove = (index: number, event: AnyPlatformEvent<T>): void => {
		if (!this.enabled) {
			return;
		}
		this.#cursor.forceSyncFocus = true;
		this.#cursor.forceScrollIntoView = false;
		if (this.#props().focusItemOnHover ?? true) {
			this.#itemActivated(index, "pointer", event);
		}
	};

	/**
	 * The pointer left an item. When that clears the highlight, the pending item focus is canceled
	 * and focus goes back to the popup: the platform moves it there while focus is inside it.
	 */
	itemPointerLeave = (
		source: ListItemLeaveSource,
		event: AnyPlatformEvent<T>,
	): { readonly focus: "popup" } | null => {
		const cursor = this.#cursor;
		if (!this.enabled || !this.#popup.open || !cursor.pointerModality || source.touch) {
			return null;
		}
		cursor.forceSyncFocus = true;
		if (!(this.#props().focusItemOnHover ?? true) || source.intoItem) {
			return null;
		}
		cursor.index = -1;
		this.#navigate("pointer", event);
		cursor.cancelQueuedFocus?.();
		cursor.cancelQueuedFocus = null;
		return { focus: "popup" };
	};

	/** The pointer moved over the popup: hovering leads again. */
	popupPointerMove = (): void => {
		if (this.enabled) {
			this.#cursor.pointerModality = true;
		}
	};

	/**
	 * A key on the popup. Shift+Tab from inside the open list closes it (focus returns to the
	 * trigger); the other keys navigate.
	 */
	popupKeyDown = (
		input: KeyInput,
		source: ListPopupKeySource,
		event: PlatformEvent<T, typeof REASONS.listNavigation>,
	): ListKeyResult => {
		if (!this.enabled) {
			return NOTHING;
		}
		if (input.key === "Tab" && input.shiftKey && this.#popup.open && source.targetInPopup) {
			const details = createChangeEventDetails<typeof REASONS.focusOut, {}, T>(
				REASONS.focusOut,
				event as PlatformEvent<T, typeof REASONS.focusOut>,
			);
			this.#popup.setOpen(false, details);
			return details.isCanceled ? { stop: true } : { stop: true, focus: "anchor" };
		}
		return this.#listKeyDown(input, source, event);
	};

	/**
	 * A key on the trigger. `focusInside` says whether focus rests in the trigger rather than on an
	 * item. An arrow, Enter or Space that opens the list opens it through the popup.
	 */
	triggerKeyDown = (
		input: KeyInput,
		source: { readonly trigger: T["element"]; readonly focusInside: boolean },
		event: PlatformEvent<T, typeof REASONS.listNavigation>,
	): ListKeyResult => {
		if (!this.enabled) {
			return NOTHING;
		}
		const open = this.#popup.open;
		const isMainKey = isVerticalKey(input.key);
		this.#cursor.pointerModality = false;
		if (isMainKey || input.key === "Enter" || input.key.trim() === "") {
			this.#cursor.key = input.key;
		}
		if (!isMainKey) {
			return NOTHING;
		}
		const selectedIndex = this.#props().selectedIndex ?? null;
		if (selectedIndex != null) {
			this.#cursor.index = selectedIndex;
		}
		let result: ListKeyResult;
		if (open) {
			const fromTrigger: ListPopupKeySource = {
				fromInside: source.focusInside,
				focusOutsideItems: true,
				onPopupFocusElement: false,
				targetInPopup: false,
			};
			result = { ...this.#listKeyDown(input, fromTrigger, event), stop: true };
			this.#navigate("keyboard", event);
		} else {
			this.#popup.setOpen(
				true,
				createChangeEventDetails<typeof REASONS.listNavigation, {}, T>(
					REASONS.listNavigation,
					event,
					source.trigger,
				),
				{ eventType: "keydown" },
			);
			result = { stop: true };
		}
		return result;
	};

	/** Moves focus to the highlighted item: the platform applies a key's `"item"` target with it. */
	focusItem = (): void => {
		// A synchronous navigation supersedes a deferred focus from an earlier update.
		this.#cancelFocusFrame?.();
		this.#cancelFocusFrame = null;
		const focus = this.#focus;
		const cursor = this.#cursor;
		const items = this.#popup.collection;
		// A newer item focus replaces the one the list queued before it, which would land late.
		const runFocus = (item: T["element"]) => {
			cursor.cancelQueuedFocus?.();
			cursor.cancelQueuedFocus = focus.focusItem(item, cursor.forceSyncFocus);
		};
		const initialItem = items.elementAt(cursor.index);
		const forceScrollIntoView = cursor.forceScrollIntoView;
		if (initialItem) {
			runFocus(initialItem);
		}
		const afterFocus = () => {
			const waitedItem = items.elementAt(cursor.index) || initialItem;
			if (!waitedItem) {
				return;
			}
			if (!initialItem) {
				runFocus(waitedItem);
			}
			if (forceScrollIntoView || !cursor.pointerModality) {
				focus.scrollItem(waitedItem);
			}
		};
		if (cursor.forceSyncFocus) {
			afterFocus();
		} else {
			this.#cancelFocusFrame = this.#scheduler.frame(afterFocus);
		}
	};

	// A navigation the component declined (it keeps its own active index) leaves the cursor where
	// the rendered highlight is.
	#reconcile(): void {
		const activeIndex = this.#popup.activeIndex;
		if (
			activeIndex != null &&
			activeIndex !== this.#cursor.index &&
			!isIndexOutOfBounds(this.#popup.collection.size, activeIndex)
		) {
			this.#cursor.index = activeIndex;
		}
	}

	// A key on the popup, or an arrow on the trigger of the open list.
	#listKeyDown(
		input: KeyInput,
		source: ListPopupKeySource,
		event: PlatformEvent<T, typeof REASONS.listNavigation>,
	): ListKeyResult {
		const cursor = this.#cursor;
		cursor.pointerModality = false;
		cursor.forceSyncFocus = true;
		// Chrome repeats a key an IME composition handles.
		if (input.composing) {
			return NOTHING;
		}
		const popup = this.#popup;
		// A closing list (animating out) doesn't navigate.
		if (!popup.open && source.onPopupFocusElement) {
			return NOTHING;
		}
		const list = popup.collection;
		this.#reconcile();
		const minIndex = getMinIndex(list, NO_DISABLED_INDICES);
		const maxIndex = getMaxIndex(list, NO_DISABLED_INDICES);
		let stop = false;
		if (input.key === "Home" || input.key === "End") {
			stop = true;
			cursor.index = input.key === "Home" ? minIndex : maxIndex;
			this.#navigate("keyboard", event);
		}
		if (!isVerticalKey(input.key)) {
			return { stop };
		}
		// Focus on a container in the popup (not an item): the key enters the list at its end.
		if (popup.open && source.fromInside && source.focusOutsideItems) {
			cursor.index = isToEndKey(input.key) ? minIndex : maxIndex;
			// An unchanged highlight moves no focus by itself: the item is focused here. A changed
			// one is focused by the sync that follows the new index.
			const unchanged = popup.activeIndex === cursor.index;
			this.#navigate("keyboard", event);
			return unchanged ? { stop: true, focus: "item" } : { stop: true };
		}
		cursor.index = getNextIndex(list, cursor.index, !isToEndKey(input.key), NO_DISABLED_INDICES);
		this.#navigate("keyboard", event);
		return { stop: true };
	}

	// The list opened and mounted, or closed or unmounted after being mounted: an opening starts
	// at the selected index, a close forgets the highlight.
	#syncSelected(openAndMounted: boolean, wasMounted: boolean): void {
		const cursor = this.#cursor;
		const selectedIndex = this.#props().selectedIndex ?? null;
		if (openAndMounted) {
			cursor.index = selectedIndex ?? -1;
			if (cursor.focusItemOnOpen && selectedIndex != null) {
				cursor.forceScrollIntoView = true;
				this.#navigate(undefined, undefined);
			}
		} else if (wasMounted) {
			cursor.index = -1;
			this.#navigate(undefined, undefined);
		}
	}

	// Whether an opening without an active index highlights its first (or last) item once the
	// list has items: on a key that opened it, or always for an opening that asks for it.
	#wantsInitialHighlight(firstOpen: boolean): boolean {
		const { key, focusItemOnOpen } = this.#cursor;
		return firstOpen && Boolean(focusItemOnOpen) && (key != null || focusItemOnOpen === true);
	}

	// The first highlight of an opening: the first item, or the last when the opening key moves
	// toward the start. Attribute-disabled items are skipped.
	#highlightInitial(): void {
		const cursor = this.#cursor;
		const list = this.#popup.collection;
		cursor.index =
			cursor.key == null || isToEndKey(cursor.key) ? getMinIndex(list) : getMaxIndex(list);
		cursor.key = null;
		this.#navigate(undefined, undefined);
	}

	// The first highlight waits until the list has items: at once if possible, else a microtask,
	// then a frame, never more. A highlight that arrived meanwhile (the selected item, once it
	// registered) is kept.
	#waitForListPopulated(): void {
		this.#cancelPopulateWait?.();
		let runs = 0;
		const attempt = () => {
			this.#cancelPopulateWait = null;
			if (this.#popup.collection.elementAt(0) == null) {
				if (runs < 2) {
					this.#cancelPopulateWait = runs
						? this.#scheduler.frame(attempt)
						: this.#scheduler.microtask(attempt);
				}
				runs += 1;
				return;
			}
			if (this.#popup.activeIndex == null) {
				this.#highlightInitial();
			}
		};
		attempt();
	}

	// The active index while open: focus follows it; an opening highlights its first item.
	#followActiveIndex(open: boolean, mounted: boolean, activeIndex: number | null): void {
		const cursor = this.#cursor;
		if (!open) {
			cursor.forceSyncFocus = false;
			return;
		}
		if (!mounted) {
			return;
		}
		if (activeIndex == null) {
			cursor.forceSyncFocus = false;
			if (this.#props().selectedIndex != null) {
				return;
			}
			// Reset while open (the list changed).
			if (this.#previousMounted) {
				cursor.index = -1;
				this.focusItem();
			}
			if (this.#wantsInitialHighlight(!this.#previousOpen || !this.#previousMounted)) {
				this.#waitForListPopulated();
			}
		} else if (!isIndexOutOfBounds(this.#popup.collection.size, activeIndex)) {
			// An index the list doesn't hold (yet) moves nothing.
			cursor.index = activeIndex;
			this.focusItem();
			cursor.forceScrollIntoView = false;
		}
	}

	/**
	 * What the open state and the selected index mean before the update renders (an opening starts
	 * at the selected index, a close forgets the highlight), and once it rendered (focus follows the
	 * active index, and an opening first waits for items to highlight). Called once by the popup's
	 * store.
	 */
	connect(): void {
		const popup = this.#popup;
		const enabled = () => this.#props().enabled ?? true;
		this.#previousOpen = popup.open;
		this.#previousMounted = popup.positionerElement != null;
		// A close forgets the opening's key and its `focusItemOnOpen`.
		watch.pre(
			() => popup.open,
			(open) => {
				if (!open) {
					this.#cursor.key = null;
					this.#cursor.focusItemOnOpen = "auto";
				}
			},
		);
		// The selected index on opening; a close or unmount forgets the highlight.
		watch.pre(
			[enabled, () => popup.open, () => popup.positionerElement, () => this.#props().selectedIndex],
			([isEnabled, open, positioner]) => {
				if (isEnabled) {
					this.#syncSelected(open && positioner != null, this.#previousMounted);
				}
			},
		);
		// Focus follows the highlight, then the values this update settled on become the previous
		// ones.
		watch(
			[enabled, () => popup.open, () => popup.positionerElement, () => popup.activeIndex],
			([isEnabled, open, positioner, activeIndex]) => {
				const mounted = positioner != null;
				if (isEnabled) {
					this.#followActiveIndex(open, mounted, activeIndex);
				}
				this.#previousOpen = open;
				this.#previousMounted = mounted;
			},
		);
		// The pending first highlight and the deferred focus never outlive the list.
		$effect(() => () => {
			this.#cancelPopulateWait?.();
			this.#cancelFocusFrame?.();
		});
	}
}
