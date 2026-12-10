// What a popup list's navigation reads and returns: its props, the view of the popup that owns it,
// what the platform knows about a key, and what a key did.
import type { ListOrientation, NavigableList } from "../collection/index.js";
import type {
	AnyPlatformEvent,
	ChangeEventDetails,
	PlatformTypes,
	REASONS,
} from "../kernel/index.js";
import type { OpenChangeSource } from "../popup-base/index.js";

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
	/** The axes the arrows move along. @default "vertical" */
	readonly orientation?: ListOrientation | undefined;
	/**
	 * The axes the trigger's arrows open the closed list along, when they differ from the list's own
	 * (a filterable menu's input sits above its list, whatever its orientation). @default orientation
	 */
	readonly triggerOrientation?: ListOrientation | undefined;
	/** Whether the text runs right to left: Left and Right swap. @default false */
	readonly rtl?: boolean | undefined;
	/** Whether the arrows wrap around the ends. @default false */
	readonly loop?: boolean | undefined;
	/**
	 * Whether the list is nested in another (a submenu): its parent's cross-axis key opens it, and
	 * its own closes it back to its trigger. @default false
	 */
	readonly nested?: boolean | undefined;
	/** The axes of the list a nested list sits in. @default "vertical" */
	readonly parentOrientation?: ListOrientation | undefined;
	/** Whether Tab closes the open list as Shift+Tab does. @default false */
	readonly closeOnTab?: boolean | undefined;
	/** Whether an arrow on the trigger opens the list. @default true */
	readonly openOnArrowKeyDown?: boolean | undefined;
	/**
	 * Whether focus stays where it is (a filter input) while the highlight moves: items are
	 * scrolled into view but never focused, and the popup never takes focus back. @default false
	 */
	readonly virtual?: boolean | undefined;
	/** With `loop`, whether an arrow past an end clears the highlight before it wraps. @default false */
	readonly allowEscape?: boolean | undefined;
	/**
	 * The row of the item at an index, for a list laid out as a grid: Up and Down then move to the
	 * same column of the next row (`undefined` for an item not rendered). @default undefined
	 */
	readonly gridRowOf?: ((index: number) => unknown) | undefined;
	/** Whether Home and End move the highlight (a typeable reference keeps them for its caret). @default true */
	readonly homeEnd?: boolean | undefined;
	/** Whether the pointer leaving an item clears the highlight. @default true */
	readonly resetOnPointerLeave?: boolean | undefined;
	/**
	 * Whether an opening highlights an item: by its input (`auto`: a key or a screen reader's press
	 * does), or always, or never. @default "auto"
	 */
	readonly focusItemOnOpen?: boolean | "auto" | undefined;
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
	/** The trigger the popup is anchored to: a nested list hands its close key on from it. */
	readonly anchorElement?: T["element"] | null | undefined;
	/** Where focus returns when the list closes by a key, instead of the anchor. */
	readonly returnFocusTarget?: T["element"] | null | undefined;
	/**
	 * A nested list closed with a key that also steps the list it sits in: that list moves on from
	 * `trigger`. Returns `false` when it didn't take the key (focus returns), `true` when it did with
	 * nothing to focus, or the item to focus.
	 */
	handToParent?(
		trigger: T["element"] | null,
		key: string,
		event: AnyPlatformEvent<T>,
	): boolean | T["element"];
}

/**
 * Where focus goes after a key: the highlighted item, the element the popup is anchored to, an
 * element focus returns to, or an item of the list a nested list handed its key to.
 */
export type ListFocusTarget<T extends PlatformTypes = PlatformTypes> =
	| "item"
	| "anchor"
	| { readonly element: T["element"] }
	| { readonly item: T["element"] };

/** What a key on the list did, for the platform to apply. */
export interface ListKeyResult<T extends PlatformTypes = PlatformTypes> {
	/** Whether to stop the event (prevent its default and its propagation). */
	readonly stop: boolean;
	/** Where focus goes: the highlighted item although the index didn't change, or another target. */
	readonly focus?: ListFocusTarget<T> | undefined;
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
	/**
	 * A nested list closed while the pointer led: focus goes back to the list it sits in, so its
	 * arrows keep working. None for a list that isn't nested.
	 */
	returnToParent?(): void;
}

/** A list navigation's bookkeeping, which its intents and its lifetime share. Nothing renders it. */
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
