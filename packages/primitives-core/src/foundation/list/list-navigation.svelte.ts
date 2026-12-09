import {
	getMaxIndex,
	getMinIndex,
	isCrossAxisCloseKey,
	isCrossAxisOpenKey,
	isIndexOutOfBounds,
	isMainAxisKey,
	isMainAxisToEndKey,
	type ListOrientation,
	stepIndex,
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
	ListFocusTarget,
	ListItemLeaveSource,
	ListKeyResult,
	ListNavigationProps,
	ListPopupKeySource,
	ListCursor,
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

const NOTHING: ListKeyResult<never> = { stop: false };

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

	get #orientation(): ListOrientation {
		return this.#props().orientation ?? "vertical";
	}

	get #triggerOrientation(): ListOrientation {
		return this.#props().triggerOrientation ?? this.#orientation;
	}

	get #rtl(): boolean {
		return this.#props().rtl ?? false;
	}

	// Whether focus stays outside the items (a filter input) while the highlight moves.
	get #virtual(): boolean {
		return this.#props().virtual ?? false;
	}

	get #focusItemOnOpen(): boolean | "auto" {
		return this.#props().focusItemOnOpen ?? "auto";
	}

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
			focusItemOnOpen: props().focusItemOnOpen ?? "auto",
			cancelQueuedFocus: null,
		};
	}

	// Reports the cursor to the popup, with the input that moved it.
	#navigate(input: HighlightInput, event: AnyPlatformEvent<T> | undefined): void {
		const index = this.#cursor.index;
		this.#popup.navigate(index === -1 ? null : index, input, event);
	}

	/**
	 * The trigger itself took focus while the list is open: the highlight is cleared, unless focus
	 * is virtual.
	 */
	triggerFocus = (event: AnyPlatformEvent<T>): void => {
		if (this.enabled && this.#popup.open && !this.#virtual) {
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
			const focusItemOnOpen = this.#focusItemOnOpen;
			this.#cursor.focusItemOnOpen =
				(focusItemOnOpen === "auto" && virtualPress) || focusItemOnOpen;
		}
	};

	/**
	 * A mouse press or click on the trigger: a virtual click highlights an item on opening, unless
	 * focus is virtual (the input keeps it).
	 */
	triggerMouse = (virtualClick: boolean): void => {
		if (this.enabled && virtualClick && this.#focusItemOnOpen === "auto") {
			this.#cursor.focusItemOnOpen = !this.#virtual;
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
	 * The pointer left an item. When that clears the highlight (`resetOnPointerLeave`), the pending
	 * item focus is canceled and focus goes back to the popup: the platform moves it there while
	 * focus is inside it. Virtual focus stays where it is.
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
		const props = this.#props();
		const resets = (props.resetOnPointerLeave ?? true) && (props.focusItemOnHover ?? true);
		if (!resets || source.intoItem) {
			return null;
		}
		cursor.cancelQueuedFocus?.();
		cursor.cancelQueuedFocus = null;
		cursor.index = -1;
		this.#navigate("pointer", event);
		return this.#virtual ? null : { focus: "popup" };
	};

	/** The pointer moved over the popup: hovering leads again. */
	popupPointerMove = (): void => {
		if (this.enabled) {
			this.#cursor.pointerModality = true;
		}
	};

	/**
	 * A key on the popup. Shift+Tab (and Tab with `closeOnTab`) from inside the open list closes it
	 * (focus returns to the trigger), unless focus is virtual; the other keys navigate.
	 */
	popupKeyDown = (
		input: KeyInput,
		source: ListPopupKeySource,
		event: PlatformEvent<T, typeof REASONS.listNavigation>,
	): ListKeyResult<T> => {
		if (!this.enabled) {
			return NOTHING;
		}
		const closes = input.key === "Tab" && (input.shiftKey || (this.#props().closeOnTab ?? false));
		if (closes && this.#popup.open && source.targetInPopup && !this.#virtual) {
			const details = createChangeEventDetails<typeof REASONS.focusOut, {}, T>(
				REASONS.focusOut,
				event as PlatformEvent<T, typeof REASONS.focusOut>,
			);
			this.#popup.setOpen(false, details);
			return details.isCanceled ? { stop: true } : { stop: true, focus: this.#returnFocus() };
		}
		return this.#listKeyDown(input, source, event);
	};

	/**
	 * A key on the trigger. `focusInside` says whether focus rests in the trigger rather than on an
	 * item. A main-axis arrow, Enter or Space that opens the list opens it through the popup; a
	 * nested list opens on its parent's cross-axis key instead. With virtual focus, the keys on the
	 * element holding focus (a filter input) navigate the open list.
	 */
	triggerKeyDown = (
		input: KeyInput,
		source: { readonly trigger: T["element"]; readonly focusInside: boolean },
		event: PlatformEvent<T, typeof REASONS.listNavigation>,
	): ListKeyResult<T> => {
		if (!this.enabled) {
			return NOTHING;
		}
		const props = this.#props();
		const open = this.#popup.open;
		const nested = props.nested ?? false;
		const parentOrientation = props.parentOrientation ?? "vertical";
		this.#cursor.pointerModality = false;
		if (this.#virtual && open && !nested) {
			const fromFocus: ListPopupKeySource = {
				fromInside: source.focusInside,
				focusOutsideItems: true,
				onPopupFocusElement: false,
				targetInPopup: false,
			};
			return this.#listKeyDown(input, fromFocus, event);
		}
		// A list that doesn't open on arrows doesn't highlight while closed either.
		if (!open && !(props.openOnArrowKeyDown ?? true) && input.key.indexOf("Arrow") === 0) {
			return NOTHING;
		}
		const isMainKey = isMainAxisKey(input.key, open ? this.#orientation : this.#triggerOrientation);
		const isParentCrossKey = isCrossAxisOpenKey(input.key, parentOrientation, this.#rtl);
		if (
			(nested ? isParentCrossKey : isMainKey) ||
			input.key === "Enter" ||
			input.key.trim() === ""
		) {
			// The parent's own axis key isn't the nested list's opening key.
			const isParentMainKey = nested && isMainAxisKey(input.key, parentOrientation);
			this.#cursor.key = isParentMainKey ? null : input.key;
		}
		if (nested) {
			if (!isParentCrossKey) {
				return NOTHING;
			}
			if (open) {
				this.#cursor.index = getMinIndex(this.#popup.collection);
				this.#navigate("keyboard", event);
			} else {
				this.#openFromKey(source.trigger, event);
			}
			return { stop: true };
		}
		if (!isMainKey) {
			return NOTHING;
		}
		const selectedIndex = props.selectedIndex ?? null;
		if (selectedIndex != null) {
			this.#cursor.index = selectedIndex;
		}
		if (!open) {
			this.#openFromKey(source.trigger, event);
			return { stop: true };
		}
		const fromTrigger: ListPopupKeySource = {
			fromInside: source.focusInside,
			focusOutsideItems: true,
			onPopupFocusElement: false,
			targetInPopup: false,
		};
		const result = { ...this.#listKeyDown(input, fromTrigger, event), stop: true };
		this.#navigate("keyboard", event);
		return result;
	};

	#openFromKey(
		trigger: T["element"],
		event: PlatformEvent<T, typeof REASONS.listNavigation>,
	): void {
		this.#popup.setOpen(
			true,
			createChangeEventDetails<typeof REASONS.listNavigation, {}, T>(
				REASONS.listNavigation,
				event,
				trigger,
			),
			{ eventType: "keydown" },
		);
	}

	// Where focus returns when the list closes by a key: the popup's return target, else the anchor.
	#returnFocus(): ListFocusTarget<T> {
		const target = this.#popup.returnFocusTarget;
		return target != null ? { element: target } : "anchor";
	}

	/** Moves focus to the highlighted item: the platform applies a key's `"item"` target with it. */
	focusItem = (): void => {
		// A synchronous navigation supersedes a deferred focus from an earlier update.
		this.#cancelFocusFrame?.();
		this.#cancelFocusFrame = null;
		const focus = this.#focus;
		const cursor = this.#cursor;
		const items = this.#popup.collection;
		const virtual = this.#virtual;
		// A newer item focus replaces the one the list queued before it, which would land late.
		const runFocus = (item: T["element"]) => {
			if (virtual) {
				return;
			}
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
	): ListKeyResult<T> {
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
		const props = this.#props();
		const orientation = this.#orientation;
		const rtl = this.#rtl;
		if ((props.nested ?? false) && isCrossAxisCloseKey(input.key, orientation, rtl)) {
			// The list it sits in moves on its own axis key; any other close key stops here.
			const toParent = isMainAxisKey(input.key, props.parentOrientation ?? "vertical");
			return this.#closeNested(toParent, input, event);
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
		if (!isMainAxisKey(input.key, orientation)) {
			return { stop };
		}
		// Focus on a container in the popup (not an item): the key enters the list at its end.
		if (popup.open && !this.#virtual && source.fromInside && source.focusOutsideItems) {
			cursor.index = isMainAxisToEndKey(input.key, orientation, rtl) ? minIndex : maxIndex;
			// An unchanged highlight moves no focus by itself: the item is focused here. A changed
			// one is focused by the sync that follows the new index.
			const unchanged = popup.activeIndex === cursor.index;
			this.#navigate("keyboard", event);
			return unchanged ? { stop: true, focus: "item" } : { stop: true };
		}
		cursor.index = stepIndex(list, cursor.index, {
			decrement: !isMainAxisToEndKey(input.key, orientation, rtl),
			loop: props.loop ?? false,
			allowEscape: props.allowEscape ?? false,
			disabledIndices: NO_DISABLED_INDICES,
		});
		this.#navigate("keyboard", event);
		return { stop: true };
	}

	// A nested list's close key: the list closes, then the key goes on to the list it sits in when
	// it is that list's own axis key; otherwise focus returns to the trigger.
	#closeNested(
		toParent: boolean,
		input: KeyInput,
		event: PlatformEvent<T, typeof REASONS.listNavigation>,
	): ListKeyResult<T> {
		const popup = this.#popup;
		const trigger = popup.anchorElement ?? null;
		popup.setOpen(
			false,
			createChangeEventDetails<typeof REASONS.listNavigation, {}, T>(REASONS.listNavigation, event),
		);
		if (!toParent) {
			return { stop: true, focus: this.#returnFocus() };
		}
		const answer = popup.handToParent?.(trigger, input.key, event) ?? false;
		if (answer === true) {
			return { stop: false };
		}
		return answer === false
			? { stop: false, focus: this.#returnFocus() }
			: { stop: false, focus: { item: answer } };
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
		const props = this.#props();
		const toStart =
			cursor.key == null ||
			(props.nested ?? false) ||
			// The key came from the trigger: it reads on the trigger's orientation.
			isMainAxisToEndKey(cursor.key, this.#triggerOrientation, this.#rtl);
		cursor.index = toStart ? getMinIndex(list) : getMaxIndex(list);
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

	// A nested list that unmounted while the pointer led returns focus to the list it sits in, so
	// its arrows keep working.
	#returnToParent(): void {
		if ((this.#props().nested ?? false) && !this.#virtual && this.#cursor.pointerModality) {
			this.#focus.returnToParent?.();
		}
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
		// A close forgets the opening's key; `focusItemOnOpen` follows its prop, except that an
		// opening keeps what its input asked for over `auto`.
		watch.pre([() => popup.open, () => this.#focusItemOnOpen], ([open, focusItemOnOpen]) => {
			if (!open) {
				this.#cursor.key = null;
			}
			if (!open || focusItemOnOpen !== "auto") {
				this.#cursor.focusItemOnOpen = focusItemOnOpen;
			}
		});
		// The selected index on opening; a close or unmount forgets the highlight.
		watch.pre(
			[enabled, () => popup.open, () => popup.positionerElement, () => this.#props().selectedIndex],
			([isEnabled, open, positioner]) => {
				if (isEnabled) {
					this.#syncSelected(open && positioner != null, this.#previousMounted);
				}
			},
		);
		// Focus follows the highlight, then a nested list's return, then the values this update
		// settled on become the previous ones.
		watch(
			[enabled, () => popup.open, () => popup.positionerElement, () => popup.activeIndex],
			([isEnabled, open, positioner, activeIndex], [wasEnabled, , wasPositioner]) => {
				const mounted = positioner != null;
				if (isEnabled) {
					this.#followActiveIndex(open, mounted, activeIndex);
				}
				const changed = isEnabled !== wasEnabled || positioner !== wasPositioner;
				if (changed && isEnabled && !mounted && this.#previousMounted) {
					this.#returnToParent();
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
