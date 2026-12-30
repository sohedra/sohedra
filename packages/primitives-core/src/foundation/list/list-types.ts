// What a popup list's navigation reads and returns: its props, the view of the popup that owns it,
// what the platform knows about a key, and what a key did.
import type { ListOrientation, NavigableList, OrderedItems } from "../collection/index.js";
import type { FieldRootView } from "../form/index.js";
import type {
	AnyPlatformEvent,
	ChangeEventDetails,
	FocusFacts,
	PlatformTypes,
	REASONS,
	GenericEventDetails,
	PlatformEvent,
	Scheduler,
	Bound,
} from "../kernel/index.js";
import type { OpenChangeFacts } from "../popup-base/index.js";

/** The kind of input that moved the highlight: a key, the pointer, or another reason. */
export type HighlightModality = "keyboard" | "pointer" | undefined;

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
	/** The index of `element`, or `-1` for none of the items. */
	indexOf(element: T["element"] | null | undefined): number;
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
		input: HighlightModality,
		event: AnyPlatformEvent<T> | undefined,
	): void;
	/** Opens or closes the popup. */
	setOpen(open: boolean, details: ListOpenChangeDetails<T>, source?: OpenChangeFacts): boolean;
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
export interface ListPopupKeyFacts<T extends PlatformTypes = PlatformTypes> {
	/** The element the listener is on: the popup's focus element, or a popup nested in it. */
	readonly element: T["element"];
	/** Whether the listener is on the popup's focus element (not a popup nested in it). */
	readonly onPopupFocusElement: boolean;
	/**
	 * Whether the key's target is in the popup's focus element, not in a popup nested in it (which
	 * handles its own Tab): Shift+Tab from there closes the list.
	 */
	readonly targetInPopup: boolean;
}

/** Where focus rested when a key went down, as the list reads it from the focus record. */
export interface ListKeyOrigin {
	/** Whether focus rests inside the element the key's listener is on. */
	readonly fromInside: boolean;
	/** Whether focus rests on no item. */
	readonly focusOutsideItems: boolean;
	/** Whether the listener is on the popup's focus element (not a popup nested in it). */
	readonly onPopupFocusElement: boolean;
}

/** What the pointer did when it left an item. */
export interface ListItemLeaveFacts {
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

/** Whether an item's value matches a selected value (the `isItemEqualToValue` prop). */
export type ItemEqualityComparer<Item = unknown, Value = Item> = (
	itemValue: Item,
	selectedValue: Value,
) => boolean;

/** What an open list's selection anchor follows when its items change. */
export interface OpenSelectionInput {
	/** The item values before the change, and the value the selected index located then. */
	readonly previous: { readonly values: readonly unknown[]; readonly anchor: unknown };
	/** The item values now. */
	readonly values: readonly unknown[];
	/** The value now. */
	readonly value: unknown;
	readonly comparer: ItemEqualityComparer;
	readonly multiple: boolean;
}

export type ToString = ((item: unknown) => string) | undefined;

/** What decides whether a list's hidden input takes part in forms. */
export interface HiddenInputFacts {
	/** The list is inside a field, which validates through the input. */
	readonly inField: boolean;
	/** The name the input submits under. */
	readonly name: string | undefined;
	/** The `autoComplete` the input asks the browser to fill. */
	readonly autoComplete: string | undefined;
	readonly required: boolean;
}

/** What a list's Value part shows without `children`: its placeholder, or the selected labels. */
export type ListValueDisplay =
	| { readonly placeholder: true }
	| { readonly placeholder: false; readonly labels: readonly unknown[] };

/** Why the highlight changed: a key, the pointer, or another reason (an opening, a close). */
export type ListHighlightReason =
	| typeof REASONS.keyboard
	| typeof REASONS.pointer
	| typeof REASONS.none;

/** The details of a highlight change: its reason and event, and the item's index (`-1` for none). */
export type ListHighlightDetails<T extends PlatformTypes = PlatformTypes> = GenericEventDetails<
	ListHighlightReason,
	{ index: number },
	T
>;

/** What a highlight report reads from its component's props. */
export interface ListHighlightReportProps<T extends PlatformTypes, Extra extends object> {
	/** Called with the highlighted item's value (`undefined` for none) each time it changes. */
	readonly onHighlight:
		| ((itemValue: unknown, details: GenericEventDetails<ListHighlightReason, Extra, T>) => void)
		| undefined;
	/** Whether two item values are the same item's: an equal value at the same index is no change. */
	readonly isItemEqualToValue: ItemEqualityComparer;
}

/** What a highlight report is given once, by the store that owns it. */
export interface ListHighlightReportDeps<T extends PlatformTypes, Extra extends object> {
	/** The highlight the component holds, and the item values by index. */
	readonly list: {
		readonly activeIndex: number | null;
		valueAt(index: number): unknown;
	};
	/** The platform's event for a change no event caused (an opening, a close). */
	readonly changeEvent: () => PlatformEvent<T, typeof REASONS.none>;
	/** The details' own fields for the item at `index` (`null` for none): Select's index, Menu's label. */
	readonly extra: (index: number | null) => Extra;
}

/** What a grid step reads: the items' rows, which are disabled, and the navigable range. */
export interface GridStepInput {
	/** The highlighted index, `-1` for none. */
	readonly index: number;
	/** The number of items. */
	readonly count: number;
	/** The row of the item at an index (`null` for an item the list doesn't render). */
	rowOf(index: number): unknown;
	isDisabled(index: number): boolean;
	readonly minIndex: number;
	readonly maxIndex: number;
	/** Whether a step past the first or last row wraps to the other end. */
	readonly loop: boolean;
	/** The columns assumed when the rows can't be read. @default 2 */
	readonly cols?: number | undefined;
}

/** What an item focus is given once, by the list navigation that owns it. */
export interface ListItemFocusDeps<T extends PlatformTypes> {
	/** The popup the list belongs to, whose collection holds the items. */
	readonly popup: ListPopupView<T>;
	/** The platform's scheduler: a deferred focus waits a frame. */
	readonly scheduler: Scheduler;
	/** How the platform moves focus to an item and brings it into view. */
	readonly focus: ListFocus<T>;
	/** The navigation's cursor: the index to focus, and how. */
	readonly cursor: ListCursor;
	/** Whether focus stays outside the items (a filter input): nothing is focused, only scrolled. */
	readonly virtual: () => boolean;
}

/** What following moved items is given once, by the list navigation that owns it. */
export type ListMovedItemsDeps<T extends PlatformTypes> = Pick<
	ListItemFocusDeps<T>,
	"popup" | "cursor" | "virtual"
>;

/** What a list's navigation is given once. */
export interface ListNavigationDeps<T extends PlatformTypes = PlatformTypes> {
	/** The popup the list belongs to: the component's store. */
	readonly popup: ListPopupView<T>;
	/** The platform's scheduler: an opening's first highlight waits for the items. */
	readonly scheduler: Scheduler;
	/** How the platform moves focus to an item and brings it into view. */
	readonly focus: ListFocus<T>;
	/** Where focus is: a key enters the list at its ends from focus on a container. */
	readonly focusRecord: FocusFacts<T>;
}

/** What the platform saw of a press on a list popup's trigger. */
export interface ListTriggerPress {
	/** `mousedown` for a pointer press, `click` for one without a pointer (a key, a program). */
	readonly press: "mousedown" | "click";
	/** Whether the pressed element is the trigger the popup is anchored to. */
	readonly isAnchor: boolean;
}

/** Something a value change's details can cancel. */
export interface Cancelable {
	readonly isCanceled: boolean;
}

/** The Root props a list's value reads. The `value` binding is one of the deps. */
export interface ListValueProps<Details extends Cancelable> {
	/** The value the list starts with while `value` is unset. */
	readonly defaultValue: unknown;
	/** Called with a proposed value, before it is written; it may cancel the change. */
	readonly onValueChange: ((value: unknown, details: Details) => void) | undefined;
	/** The component's own name, used when its Field has none. */
	readonly name: string | undefined;
	/** Whether the value is a list of the selected item values. */
	readonly multiple: boolean | undefined;
	/** Turns an item value into the label the component shows. */
	readonly itemToStringLabel: ToString;
	/** Turns an item value into the string a form submits. */
	readonly itemToStringValue: ToString;
	/** Whether an item value matches the selected value; `Object.is` when unset. */
	readonly isItemEqualToValue: ItemEqualityComparer | undefined;
}

/** What an item registers with the list's collection: at least its value. */
export interface ListValueItemFacts {
	readonly value: unknown;
}

/** What the value reads of its component. The names are the component store's own. */
export interface ListValueView<T extends PlatformTypes> {
	readonly disabled: boolean;
	/** The items: how many, and each one's registered value. */
	readonly collection: Pick<OrderedItems<T, ListValueItemFacts>, "size" | "entries">;
}

/** What the value is given once, by its component. */
export interface ListValueDeps<T extends PlatformTypes, Details extends Cancelable> {
	/** The component's name, for its development warnings. */
	readonly name: string;
	/** The `value` binding. */
	readonly value: Bound<unknown>;
	/** The component it belongs to. */
	readonly list: ListValueView<T>;
	/** The field the component is in: `NULL_FIELD` outside a Field. */
	readonly field: FieldRootView<T>;
	/** The platform's scheduler: a list emptied after it rendered items settles a microtask later. */
	readonly scheduler: Scheduler;
	/** The component's change details for a change no user made: autofill, the items changing. */
	readonly noneDetails: (event: PlatformEvent<T, typeof REASONS.none>) => Details;
	/**
	 * Whether any value but `null` and `undefined` is a selection (a combobox's `""` too). Unset, a
	 * single value is one when it serializes to text (a select's).
	 */
	readonly anyValueSelects?: boolean | undefined;
}
