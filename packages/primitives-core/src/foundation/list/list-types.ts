// What a popup list's navigation reads and returns: its props, the view of the popup that owns it,
// what the platform knows about a key, and what a key did.
import type { NavigableList } from "../collection/index.js";
import type {
	AnyPlatformEvent,
	ChangeEventDetails,
	PlatformTypes,
	REASONS,
} from "../kernel/index.js";
import type { OpenChangeSource } from "../popup/index.js";

/** The kind of input that moved the highlight: a key, the pointer, or another reason. */
export type HighlightInput = "keyboard" | "pointer" | undefined;

/** The details a popup list's navigation opens or closes its popup with. */
export type ListOpenChangeDetails<T extends PlatformTypes = PlatformTypes> = ChangeEventDetails<
	typeof REASONS.listNavigation | typeof REASONS.focusOut,
	{},
	T
>;

/** A popup list's navigation options, from its store. Each has a default when `undefined`. */
export interface ListNavigationProps {
	/** @default true */
	readonly enabled?: boolean | undefined;
	/** Whether hovering an item highlights it. @default true */
	readonly focusItemOnHover?: boolean | undefined;
	/** The selected index, which the list highlights on opening. @default null */
	readonly selectedIndex?: number | null | undefined;
}

/** The items of a popup list as navigation reads them: what is known of each, and where it is. */
export interface ListItems<T extends PlatformTypes = PlatformTypes> extends NavigableList {
	/** The elements by index. */
	readonly elements: readonly T["element"][];
	/** The element at `index`, if any. */
	elementAt(index: number | null | undefined): T["element"] | null;
}

/**
 * The popup a list's navigation belongs to. Its member names are a popup store's own, so a
 * component store passes itself.
 */
export interface ListPopupView<T extends PlatformTypes = PlatformTypes> {
	readonly open: boolean;
	/** The positioned element; present while the list is mounted. */
	readonly positionerElement: T["element"] | null;
	/** The highlighted index the component holds. */
	readonly activeIndex: number | null;
	/** The items. */
	readonly collection: ListItems<T>;
	/**
	 * Navigation moved the highlight to `index` (`null` for none), by `input`. The component may
	 * keep its own highlight instead.
	 */
	navigate(
		index: number | null,
		input: HighlightInput,
		event: AnyPlatformEvent<T> | undefined,
	): void;
	/** Opens or closes the popup. */
	setOpen(open: boolean, details: ListOpenChangeDetails<T>, source?: OpenChangeSource): boolean;
}

/** Where focus goes after a key: the highlighted item, or the element the popup is anchored to. */
export type ListFocusTarget = "item" | "anchor";

/** What a key on the list did, for the platform to apply. */
export interface ListKeyResult {
	/** Whether to stop the event (prevent its default and its propagation). */
	readonly stop: boolean;
	/** Where focus goes: the highlighted item although the index didn't change, or the anchor. */
	readonly focus?: ListFocusTarget | undefined;
}

/** What the platform knows about a key on the popup. */
export interface ListPopupKeySource {
	/** Whether focus rests inside the popup. */
	readonly fromInside: boolean;
	/** Whether focus rests inside the popup, but not on any item. */
	readonly focusOutsideItems: boolean;
	/** Whether the listener is on the popup's focus element (not a popup nested in it). */
	readonly onPopupFocusElement: boolean;
	/**
	 * Whether the key's target is in the popup's focus element, not in a popup nested in it (which
	 * handles its own Tab): Shift+Tab from there closes the list.
	 */
	readonly targetInPopup: boolean;
}

/** What the pointer did when it left an item. */
export interface ListItemLeaveSource {
	/** Whether it was a touch. */
	readonly touch: boolean;
	/** Whether it moved onto another item, or onto content inside one. */
	readonly intoItem: boolean;
}

/**
 * How the platform moves focus for a list's navigation, in the deps of the store that owns it.
 * Core decides which item, when, and whether to scroll.
 */
export interface ListFocus<T extends PlatformTypes = PlatformTypes> {
	/** Moves focus to `element`, now (`sync`) or as the platform queues it. Returns a cancel. */
	focusItem(element: T["element"], sync: boolean): () => void;
	/** Brings `element` into view. */
	scrollItem(element: T["element"]): void;
}
