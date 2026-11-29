import { untrack } from "svelte";

import { getMaxIndex, getMinIndex, isIndexOutOfBounds, isToEndKey } from "../collection/index.js";
import {
	type AnyPlatformEvent,
	type PlatformTypes,
	type Scheduler,
	watch,
} from "../kernel/index.js";
import type {
	HighlightInput,
	ListFocus,
	ListNavigationProps,
	ListPopupView,
} from "./list-types.js";

/** The bookkeeping a list's intents and its lifetime share. Nothing renders it. */
export interface ListCursor {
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

/**
 * The lifetime half of a popup list's navigation (`ListNavigation` holds the intents): what the
 * open state, the selected index and the active index mean before and after an update renders,
 * and moving focus to the highlighted item. It shares the navigation's cursor.
 */
export class ListNavigationLifetime<T extends PlatformTypes = PlatformTypes> {
	readonly #cursor: ListCursor;
	readonly #props: () => ListNavigationProps;
	readonly #popup: ListPopupView<T>;
	readonly #scheduler: Scheduler;
	// Bookkeeping nothing renders: the open and mounted values the last update settled on, the
	// pending first highlight and the deferred focus, and how the platform moves focus.
	#previousOpen = false;
	#previousMounted = false;
	#cancelPopulateWait: (() => void) | null = null;
	#cancelFocusFrame: (() => void) | null = null;
	#focus: ListFocus<T> | null = null;

	constructor(
		cursor: ListCursor,
		props: () => ListNavigationProps,
		deps: { readonly popup: ListPopupView<T>; readonly scheduler: Scheduler },
	) {
		this.#cursor = cursor;
		this.#props = props;
		this.#popup = deps.popup;
		this.#scheduler = deps.scheduler;
	}

	/** Reports the cursor to the popup, with the input that moved it. */
	navigate(input: HighlightInput, event: AnyPlatformEvent<T> | undefined): void {
		const index = this.#cursor.index;
		this.#popup.navigate(index === -1 ? null : index, input, event);
	}

	/** Moves focus to the highlighted item, now or on the next frame, through the platform. */
	focusItem(): void {
		// A synchronous navigation supersedes a deferred focus from an earlier update.
		this.#cancelFocusFrame?.();
		this.#cancelFocusFrame = null;
		const focus = this.#focus;
		if (!focus) {
			return;
		}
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
				this.navigate(undefined, undefined);
			}
		} else if (wasMounted) {
			cursor.index = -1;
			this.navigate(undefined, undefined);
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
		this.navigate(undefined, undefined);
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

	/** See `ListNavigation.connect`. */
	connect(): void {
		const popup = this.#popup;
		const enabled = () => this.#props().enabled ?? true;
		this.#previousOpen = untrack(() => popup.open);
		this.#previousMounted = untrack(() => popup.positionerElement != null);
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
	}

	/** See `ListNavigation.connectFocus`. */
	connectFocus(focus: ListFocus<T>): void {
		this.#focus = focus;
		const popup = this.#popup;
		// Focus follows the highlight, then the values this update settled on become the previous
		// ones.
		watch(
			[
				() => this.#props().enabled ?? true,
				() => popup.open,
				() => popup.positionerElement,
				() => popup.activeIndex,
			],
			([enabled, open, positioner, activeIndex]) => {
				const mounted = positioner != null;
				if (enabled) {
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
