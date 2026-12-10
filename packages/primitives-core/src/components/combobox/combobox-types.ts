import type {
	FieldRootState,
	FieldRootView,
	FieldsetView,
	LabelableView,
} from "../../foundation/form/index.js";
import type {
	AnyPlatformEvent,
	Bound,
	ChangeEventDetails,
	GenericEventDetails,
	Orientation,
	PlatformEvent,
	PlatformTypes,
	REASONS,
} from "../../foundation/kernel/index.js";
import type {
	ItemEqualityComparer,
	ListFocus,
	ListValueStoreProps,
} from "../../foundation/list/index.js";
import type { PopupStoreDeps } from "../../foundation/popup/index.js";
import type { Align, Side } from "../../foundation/position/index.js";
import type { TransitionStatus } from "../../foundation/presence/index.js";

/**
 * Which root a combobox store serves: Combobox.Root (`combobox`), whose value is the selection, or
 * Autocomplete.Root (`autocomplete`), which selects nothing: the input's text is its value.
 */
export type ComboboxVariant = "combobox" | "autocomplete";

/** How the combobox remembers the selected value: the last one, all of them, or none. */
export type ComboboxSelectionMode = "single" | "multiple" | "none";

/** `autoHighlight` resolved: off, after typing (`true`), or as soon as the list opens. */
export type ComboboxAutoHighlightMode = false | "input-change" | "always";

/**
 * How an autocomplete filters its list and completes the input:
 * - `list`: the items are filtered by the input; the input doesn't follow the highlight.
 * - `both`: the items are filtered by the typed text; the input shows the highlighted item.
 * - `inline`: the items are static; the input shows the highlighted item.
 * - `none`: the items are static; the input doesn't follow the highlight.
 */
export type AutocompleteMode = "list" | "both" | "inline" | "none";

/** The value an autocomplete's input holds (an `<input>`'s `value`). */
export type ComboboxInputValue = string | number | readonly string[];

/** The state of Combobox.Root, which its parts' `render` snippets receive through them. */
export interface ComboboxRootState {}

/** Why the combobox opened or closed, or its value or input value changed. */
export type ComboboxRootChangeEventReason =
	| typeof REASONS.triggerPress
	| typeof REASONS.inputPress
	| typeof REASONS.outsidePress
	| typeof REASONS.itemPress
	| typeof REASONS.closePress
	| typeof REASONS.escapeKey
	| typeof REASONS.listNavigation
	| typeof REASONS.focusOut
	| typeof REASONS.inputChange
	| typeof REASONS.inputClear
	| typeof REASONS.clearPress
	| typeof REASONS.chipRemovePress
	| typeof REASONS.cancelOpen
	| typeof REASONS.imperativeAction
	| typeof REASONS.none;

/** The details of a change: why and how it happened, and `cancel()` to refuse it. */
export type ComboboxRootChangeEventDetails<T extends PlatformTypes> = ChangeEventDetails<
	ComboboxRootChangeEventReason | T["reasons"],
	{
		/**
		 * When `reason` is `input-clear` in multiple mode, indicates whether an item press caused the
		 * clear. Automatic cleanup clears omit this property.
		 */
		isItemPress?: boolean | undefined;
	},
	T
>;

/** The details of an open change, with `preventUnmountOnClose()`. */
export type ComboboxRootOpenChangeEventDetails<T extends PlatformTypes> = ChangeEventDetails<
	ComboboxRootChangeEventReason | T["reasons"],
	{
		/**
		 * When `reason` is `input-clear` in multiple mode, indicates whether an item press caused the
		 * clear. Automatic cleanup clears omit this property.
		 */
		isItemPress?: boolean | undefined;
		/** Prevents the popup from unmounting until the `unmount` action is called. */
		preventUnmountOnClose: () => void;
	},
	T
>;

/** Why the highlighted item changed: a key, the pointer, or another reason. */
export type ComboboxRootHighlightEventReason =
	| typeof REASONS.keyboard
	| typeof REASONS.pointer
	| typeof REASONS.none;

/** The details of a highlight change, with the highlighted item's index (`-1` for none). */
export type ComboboxRootHighlightEventDetails<T extends PlatformTypes> = GenericEventDetails<
	ComboboxRootHighlightEventReason,
	{ index: number },
	T
>;

/**
 * What the combobox reads from the platform when it decides, which no call carries: the text the
 * input shows and whether it holds focus, and where its list is rendered.
 */
export interface ComboboxPlatformView<T extends PlatformTypes = PlatformTypes> {
	/** The grid row an item's element sits in, `null` outside one. */
	gridRow(element: T["element"]): unknown;
	/** Whether `element` is owned by a form, which it would submit. */
	inForm(element: T["element"]): boolean;
	/** The text the input element shows, `null` without an input. */
	inputText(): string | null;
	/** Whether the input holds focus. */
	inputFocused(): boolean;
	/** Whether the positioned element is showing (a hidden kept-mounted one isn't). */
	positionerVisible(): boolean;
	/** Whether an inline list is rendered in a dialog, whose close hides it. */
	inlineInDialog(): boolean;
	/** Whether `event` is a press no pointer made: a key's click, or the key itself. */
	keyboardClick(event: AnyPlatformEvent<T> | undefined): boolean;
}

/** A group of `items`: any fields, with the group's own `items`. */
export interface ComboboxItemGroup<Item = unknown> {
	readonly [key: string]: unknown;
	readonly items: readonly Item[];
}

/** Flat or grouped items. */
export type ComboboxItemList = readonly unknown[] | readonly ComboboxItemGroup[];

/** A filter of `items` against the typed query; `itemToString` gives an item's label. */
export type ComboboxFilterFunction<Item = unknown> = (
	item: Item,
	query: string,
	itemToString?: (item: Item) => string,
) => boolean;

/** An item's label for filtering; `selected` labels a selected value when it differs. */
export type FilterItemToString = ((item: unknown) => string) & {
	selected?: ((value: unknown) => string) | undefined;
};

/** The options of Combobox's `useFilter` beside the collator's. */
export interface ComboboxFilterOptions {
	/** Whether the combobox selects several values. @default false */
	readonly multiple?: boolean | undefined;
	/** The selected value, which a single combobox's query may equal. */
	readonly value?: unknown;
}

/** What an item registers with the combobox's collection: its value. */
export interface ComboboxItemMetadata {
	readonly value: unknown;
}

/** A value `createItems()` may derive: something a `Map` keys reliably. */
export type ComboboxPrimitiveValue = string | number | bigint | boolean;

/** The options of `createItems()`. */
export interface CreateComboboxItemsOptions<
	Item,
	Value extends ComboboxPrimitiveValue = ComboboxPrimitiveValue,
> {
	/**
	 * Projects an item to the primitive value that identifies it, used as the item's selection
	 * value. `null` and `undefined` are reserved for no selection, and each item must derive a
	 * unique value. Prefer stable IDs from your application data.
	 */
	getValue: (item: Item) => Value;
	/**
	 * Projects an item to the label string that represents it in the input and when matching the
	 * typed query. The root's `itemToStringLabel` prop is the fallback for values whose item is in
	 * neither the data nor the current `filteredItems`.
	 */
	getLabel: (item: Item) => string;
}

/**
 * An opaque collection created by `createItems()`. It carries the source item and derived value
 * types so the root can infer the list item and selection value types. Pass it directly to the
 * root's `items` prop; it has no public members.
 */
export interface ComboboxItemCollection<in out Item, Value = Item> {
	readonly [itemCollectionBrand]?: (item: Item) => Value;
}

// Types the collection by its item and value; no collection carries it.
declare const itemCollectionBrand: unique symbol;

/**
 * A collection's internal shape: the root projects items to their values and resolves a selected
 * value back to its label while items are unmounted.
 */
export interface ItemCollection<Item = unknown, Value = unknown> extends ComboboxItemCollection<
	Item,
	Value
> {
	/** Source items, flat or grouped; `undefined` while loading, read as no `items` at all. */
	readonly data: readonly Item[] | readonly ComboboxItemGroup<Item>[] | undefined;
	/** Projects a source item to the value selection uses. */
	value(item: Item): Value;
	/** Whether a projected value belongs to the collection's own data. */
	hasValue(value: Value, isEqual: ItemEqualityComparer): boolean;
	/** A source item's label, for filtering in the source-item domain. */
	itemLabel(item: Item): string;
	/** A selected value's label, also for values outside the rendered items. */
	label(value: Value, isEqual: ItemEqualityComparer, fallback?: (value: Value) => string): string;
}

/** The state of Combobox.Input, which Trigger and InputGroup share. */
export interface ComboboxInputState extends FieldRootState {
	/** Whether the corresponding popup is open. */
	open: boolean;
	/** Whether the component should ignore user interaction. */
	disabled: boolean;
	/** Whether the component should ignore user edits. */
	readOnly: boolean;
	/** Indicates which side the corresponding popup is positioned relative to its anchor. */
	popupSide: Side | null;
	/** Present when the corresponding items list is empty. */
	listEmpty: boolean;
}

/** The state of Combobox.Trigger. */
export interface ComboboxTriggerState extends ComboboxInputState {
	/** Whether the combobox doesn't have a value. */
	placeholder: boolean;
}

/** The state of Combobox.InputGroup. */
export interface ComboboxInputGroupState extends ComboboxInputState {
	/** Whether the combobox doesn't have a value. */
	placeholder: boolean;
}

/** The state of Combobox.Label. */
export interface ComboboxLabelState extends FieldRootState {}

/** The state of Combobox.Value. */
export interface ComboboxValueState {}

/** The state of Combobox.Icon. */
export interface ComboboxIconState {}

/** The state of Combobox.Clear. */
export interface ComboboxClearState {
	/** Whether the popup is open. */
	open: boolean;
	/** Whether the component should ignore user interaction. */
	disabled: boolean;
	/** Whether the clear button should be visible. */
	visible: boolean;
	/** The transition status of the component. */
	transitionStatus: TransitionStatus;
}

/** The state of Combobox.Chips. */
export interface ComboboxChipsState {}

/** The state of Combobox.Chip. */
export interface ComboboxChipState {
	/** Whether the component should ignore user interaction. */
	disabled: boolean;
}

/** The state of Combobox.ChipRemove. */
export interface ComboboxChipRemoveState {
	/** Whether the component should ignore user interaction. */
	disabled: boolean;
}

/** The state of Combobox.Portal. */
export interface ComboboxPortalState {}

/** The state of Combobox.Backdrop. */
export interface ComboboxBackdropState {
	/** Whether the popup is currently open. */
	open: boolean;
	/** The transition status of the component. */
	transitionStatus: TransitionStatus;
}

/** The state of Combobox.Positioner. */
export interface ComboboxPositionerState {
	/** Whether the popup is currently open. */
	open: boolean;
	/** The side of the anchor the component is placed on. */
	side: Side;
	/** The alignment of the component relative to the anchor. */
	align: Align;
	/** Whether the anchor element is hidden. */
	anchorHidden: boolean;
	/** Whether there are no items to display. */
	empty: boolean;
	/** Why the popup skips its transitions: a click, or a dismissal. */
	instant: "click" | "dismiss" | undefined;
}

/** The state of Combobox.Popup. */
export interface ComboboxPopupState extends ComboboxPositionerState {
	/** The transition status of the component. */
	transitionStatus: TransitionStatus;
}

/** The state of Combobox.Arrow. */
export interface ComboboxArrowState {
	/** Whether the popup is currently open. */
	open: boolean;
	/** The side of the anchor the component is placed on. */
	side: Side;
	/** The alignment of the component relative to the anchor. */
	align: Align;
	/** Whether the arrow cannot be centered on the anchor. */
	uncentered: boolean;
}

/** The state of Combobox.List. */
export interface ComboboxListState {
	/** Whether the list is empty. */
	empty: boolean;
}

/** The state of Combobox.Row. */
export interface ComboboxRowState {}

/** The state of Combobox.Item. */
export interface ComboboxItemState {
	/** Whether the item should ignore user interaction. */
	disabled: boolean;
	/** Whether the item is selected. */
	selected: boolean;
	/** Whether the item is highlighted. */
	highlighted: boolean;
}

/** The state of Combobox.ItemIndicator. */
export interface ComboboxItemIndicatorState {
	/** Whether the item is selected. */
	selected: boolean;
	/** The transition status of the component. */
	transitionStatus: TransitionStatus;
}

/** The state of Combobox.Group. */
export interface ComboboxGroupState {}

/** The state of Combobox.GroupLabel. */
export interface ComboboxGroupLabelState {}

/** The state of Combobox.Separator. */
export interface ComboboxSeparatorState {
	/** The orientation of the separator. */
	orientation: Orientation;
}

/** The state of Combobox.Empty. */
export interface ComboboxEmptyState {}

/** The state of Combobox.Status. */
export interface ComboboxStatusState {}

/** The state of Combobox.Collection. */
export interface ComboboxCollectionState {}

/** The Root props the items read. */
export interface ComboboxItemsProps {
	/** Flat or grouped items, or a `createItems()` collection. */
	readonly items: unknown;
	/** The items the app filtered itself, rendered instead of the filtered `items`. */
	readonly filteredItems: ComboboxItemList | undefined;
	/** The locale the default filter compares with. */
	readonly locale: unknown;
	/** The most items the list shows; `-1` for no limit. */
	readonly limit: number | undefined;
	/** Turns an item value into the label the input shows. */
	readonly itemToStringLabel: ((value: unknown) => string) | undefined;
}

/** What the query reads of its Root's props. The input value's binding is one of the deps. */
export interface ComboboxQueryProps<T extends PlatformTypes> {
	/** The input value the combobox starts with while its binding is unset. */
	readonly defaultInputValue: ComboboxInputValue | undefined;
	/** Called with a proposed input value, before it is written; it may cancel the change. */
	readonly onInputValueChange:
		| ((value: string, details: ComboboxRootChangeEventDetails<T>) => void)
		| undefined;
}

/** The Root props the store reads, for either variant. The bindings are deps. */
export interface ComboboxStoreProps<T extends PlatformTypes>
	extends
		ListValueStoreProps<ComboboxRootChangeEventDetails<T>>,
		ComboboxItemsProps,
		ComboboxQueryProps<T> {
	/** The `defaultOpen` prop: whether the popup is first open. */
	readonly defaultOpen: boolean | undefined;
	/** Called when the popup is about to open or close; it may cancel the change. */
	readonly onOpenChange:
		| ((open: boolean, details: ComboboxRootOpenChangeEventDetails<T>) => void)
		| undefined;
	/** Called once the popup's enter or exit animations finished. */
	readonly onOpenChangeComplete: ((open: boolean) => void) | undefined;
	/** The `form` prop: the id of the form the inputs belong to. */
	readonly form: string | undefined;
	/** Whether the app virtualizes the items: each renders at its index among the filtered ones. */
	readonly virtualized: boolean | undefined;
	/** The `id` prop: the combobox's id, unless its Field gives one. */
	readonly id: string | undefined;
	/** Called with the highlighted item's value (`undefined` for none) each time it changes. */
	readonly onItemHighlighted:
		| ((itemValue: unknown, details: ComboboxRootHighlightEventDetails<T>) => void)
		| undefined;
	/** The filter: `null` shows every item; unset, the locale's text filter. */
	readonly filter: ComboboxFilterFunction | null | undefined;
	/** How an autocomplete filters and completes (Autocomplete's `mode`). */
	readonly mode: AutocompleteMode | undefined;
	/** Whether the combobox ignores user interaction. */
	readonly disabled: boolean | undefined;
	/** Whether the user may not change the value. */
	readonly readOnly: boolean | undefined;
	/** Whether a form needs a value before it submits. */
	readonly required: boolean | undefined;
	/** Whether the list is always rendered, without a popup. */
	readonly inline: boolean | undefined;
	/** Whether the open popup locks the page scroll and traps focus. */
	readonly modal: boolean | undefined;
	/** Whether the items are laid out in rows and columns. */
	readonly grid: boolean | undefined;
	/** Whether a press on the input opens the popup. */
	readonly openOnInputClick: boolean | undefined;
	/** Whether the first item is highlighted as the user types (`always`: as the list opens). */
	readonly autoHighlight: boolean | "always" | undefined;
	/** Whether the highlight stays when the pointer leaves the list. */
	readonly keepHighlight: boolean | undefined;
	/** Whether moving the pointer over items highlights them. */
	readonly highlightItemOnHover: boolean | undefined;
	/** Whether the arrows wrap around the ends of the list. */
	readonly loopFocus: boolean | undefined;
	/** Whether pressing an item submits the owning form. */
	readonly submitOnItemClick: boolean | undefined;
	/** Whether the text runs right to left. */
	readonly rtl: boolean | undefined;
}

/** What a combobox is given once, from around its Root. */
export interface ComboboxStoreDeps<T extends PlatformTypes> extends PopupStoreDeps<T> {
	/** Which Root the store serves. */
	readonly variant: ComboboxVariant;
	/** The `value` binding: the selection, or an autocomplete's input value. */
	readonly value: Bound<unknown>;
	/** Combobox.Root's `inputValue` binding. */
	readonly inputValue: Bound<ComboboxInputValue | undefined>;
	/** The field the combobox is in: `NULL_FIELD` outside a Field. */
	readonly field: FieldRootView<T>;
	/** The fieldset around it: `NULL_FIELDSET` outside one. */
	readonly fieldset: FieldsetView;
	/** The labelable it is in: `NULL_LABELABLE` outside one. */
	readonly labelable: LabelableView;
	/** The combobox's id when neither the `id` prop nor a Field gives one. */
	readonly defaultId: string;
	/** How the platform brings an item into view (focus stays on the input). */
	readonly listFocus: ListFocus<T>;
	/** The platform's event for a change no event caused. */
	readonly changeEvent: () => PlatformEvent<T, typeof REASONS.none>;
	/** What the combobox reads from the platform when it decides. */
	readonly platformView: ComboboxPlatformView<T>;
}
