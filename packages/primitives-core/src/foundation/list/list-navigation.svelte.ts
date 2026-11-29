import { untrack } from "svelte";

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
} from "../kernel/index.js";
import { type ListCursor, ListNavigationLifetime } from "./list-navigation-lifetime.svelte.js";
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
}

const NOTHING: ListKeyResult = { stop: false };

// `aria-disabled` items stay reachable: the list names no disabled indices of its own.
const NO_DISABLED_INDICES: readonly number[] = Object.freeze([]);

/**
 * The keyboard and pointer model of a vertical list inside a popup: which item arrows, Home, End
 * and hovering highlight, what the trigger's keys open, the first highlight on opening, and when
 * focus follows the highlight. Its intents decide, report the highlight to the popup and open or
 * close through it; the platform applies the focus target a key returns, and moves focus through
 * the view it gives {@link connectFocus}. Its lifetime half shares its cursor.
 */
export class ListNavigation<T extends PlatformTypes = PlatformTypes> {
	readonly #props: () => ListNavigationProps;
	readonly #popup: ListPopupView<T>;
	readonly #cursor: ListCursor;
	readonly #lifetime: ListNavigationLifetime<T>;

	/** Whether the navigation answers keys and the pointer. */
	readonly enabled: boolean = $derived.by(() => this.#props().enabled ?? true);

	/** Pure: reads the props once, untracked, for the cursor. */
	constructor(props: () => ListNavigationProps, deps: ListNavigationDeps<T>) {
		this.#props = props;
		this.#popup = deps.popup;
		this.#cursor = {
			index: untrack(props).selectedIndex ?? -1,
			key: null,
			pointerModality: true,
			forceSyncFocus: false,
			forceScrollIntoView: false,
			focusItemOnOpen: "auto",
			cancelQueuedFocus: null,
		};
		this.#lifetime = new ListNavigationLifetime<T>(this.#cursor, props, deps);
	}

	#navigate(input: HighlightInput, event: AnyPlatformEvent<T> | undefined): void {
		this.#lifetime.navigate(input, event);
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
		this.#lifetime.focusItem();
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

	/**
	 * What the open state and the selected index mean before the update renders: an opening starts
	 * at the selected index, and a close forgets the highlight. Called once by the popup's store.
	 */
	connect(): void {
		this.#lifetime.connect();
	}

	/**
	 * What the open state and the active index mean once the update rendered: focus follows the
	 * active index, and an opening first waits for items to highlight. `focus` is how the platform
	 * moves focus. Called once by the Root's wiring, after {@link connect}.
	 */
	connectFocus(focus: ListFocus<T>): void {
		this.#lifetime.connectFocus(focus);
	}
}
