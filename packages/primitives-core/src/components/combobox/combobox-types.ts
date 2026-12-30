import type { OrderedItems } from "../../foundation/collection/index.js";
import type {
	FieldRootState,
	FieldRootView,
	FieldsetView,
	LabelableView,
	FieldControlLink,
} from "../../foundation/form/index.js";
import type {
	AnyPlatformEvent,
	Bound,
	ChangeEventDetails,
	GenericEventDetails,
	Orientation,
	Platform,
	PlatformEvent,
	PlatformTypes,
	REASONS,
	Scheduler,
	FocusFacts,
	FormService,
	LocaleService,
} from "../../foundation/kernel/index.js";
import type {
	ItemEqualityComparer,
	ListFocus,
	ListValueProps,
	HighlightModality,
} from "../../foundation/list/index.js";
import type { PopupStoreDeps } from "../../foundation/popup/index.js";
import type { Align, Side } from "../../foundation/position/index.js";
import type { TransitionStatus } from "../../foundation/presence/index.js";
import type { ComboboxItemPress } from "./combobox-item-press.js";
import type { ComboboxStore } from "./combobox-store.svelte.js";

/* oxlint-disable max-lines -- One idea: Combobox's types, public and internal, in the one file its folder keeps them. */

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
 * input shows, and where its list is rendered.
 */
export interface ComboboxPlatformView<T extends PlatformTypes = PlatformTypes> {
	/** The grid row an item's element sits in, `null` outside one. */
	gridRow(element: T["element"]): unknown;
	/** Whether `element` is owned by a form, which it would submit. */
	inForm(element: T["element"]): boolean;
	/** The text the input element shows, `null` without an input. */
	inputText(): string | null;
	/** Whether the positioned element is showing (a hidden kept-mounted one isn't). */
	positionerVisible(): boolean;
	/** Whether an inline list is rendered in a dialog, whose close hides it. */
	inlineInDialog(): boolean;
	/** Whether `event` is a press no pointer made: a key's click, or the key itself. */
	keyboardClick(event: AnyPlatformEvent<T> | undefined): boolean;
	/**
	 * Whether focus moves on freely from an input outside its popup: the popup then holds none. On the
	 * web it does, as its focus guards hand Tab on.
	 * @default false
	 */
	readonly freesInput?: boolean | undefined;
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
export interface ComboboxItemFacts {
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
	/** Whether a value must be chosen before a form submits. */
	required: boolean;
	/** Indicates which side the corresponding popup is positioned relative to its anchor. */
	popupSide: Side | null;
	/** Present when the corresponding items list is empty. */
	listEmpty: boolean;
}

/** What Combobox.Input tells of itself for its state. */
export interface ComboboxInputPlace {
	/** Whether the input ignores user interaction, by its own prop too. */
	readonly disabled: boolean;
	/** Whether it is inside the popup. */
	readonly insidePopup: boolean;
}

/** The state of Combobox.Trigger. */
export interface ComboboxTriggerState extends ComboboxInputState {
	/** Whether the combobox doesn't have a value. */
	placeholder: boolean;
}

/** The state of Combobox.InputGroup. */
export interface ComboboxInputGroupState extends Omit<ComboboxInputState, "required"> {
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
	/** Whether the user is unable to remove the chip. */
	readOnly: boolean;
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
		ListValueProps<ComboboxRootChangeEventDetails<T>>,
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
	readonly rtl: boolean;
}

/** What a combobox is given once, from around its Root. */
export interface ComboboxStoreDeps<T extends PlatformTypes> extends PopupStoreDeps<T> {
	/** The platform: the popup's services, and order, focus, locale and form for the list. */
	readonly platform: Pick<
		Platform<T>,
		"scheduler" | "events" | "tree" | "order" | "focus" | "locale" | "form"
	>;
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
	/** What the combobox reads from the platform when it decides. */
	readonly platformView: ComboboxPlatformView<T>;
}

/** What a combobox's list navigation follows. */
export interface ComboboxNavigationInput {
	readonly disabled: boolean;
	readonly mode: ComboboxSelectionMode;
	readonly autoHighlight: ComboboxAutoHighlightMode;
	readonly loopFocus: boolean;
	readonly highlightItemOnHover: boolean;
	readonly keepHighlight: boolean;
	readonly grid: boolean;
	/** The row of the item at an index, in a grid (`undefined` for an item not rendered). */
	readonly gridRowOf: (index: number) => unknown;
	/** Whether an item is highlighted. */
	readonly highlighted: boolean;
	/** Whether the input sits inside the popup, so the trigger is the list's reference. */
	readonly inputInsidePopup: boolean;
	readonly rtl: boolean;
	readonly selectedIndex: number | null;
	/** Whether the user changed the query since the popup opened. */
	readonly queryChanged: boolean;
}

/**
 * The externally filtered items of a `createItems()` collection, projected to their selection
 * values, with a lookup back to the source items (built on first use).
 */
export interface ExternalWindow {
	readonly values: readonly unknown[];
	findItem(value: unknown, isEqual: ItemEqualityComparer): unknown;
}

export type RemoveIndexSignature<Type> = {
	[
		Key in keyof Type as string extends Key
			? never
			: number extends Key
				? never
				: symbol extends Key
					? never
					: Key
	]: Type[Key];
};

// Whether any constituent of `Item` explicitly declares an `items` field that may be an array.
export type HasGroupShape<Item> = Item extends object
	? "items" extends keyof RemoveIndexSignature<Item>
		? [Extract<NonNullable<Item["items"]>, ReadonlyArray<unknown>>] extends [never]
			? never[] extends NonNullable<Item["items"]>
				? true
				: never
			: true
		: never
	: never;

export type IsAny<T> = 0 extends 1 & T ? true : false;

export type GroupShapedItemsError =
	"Sohedra: items passed to createItems() cannot have an `items` array property because it marks a group. Rename the field or cast the data.";

export type RejectGroupShapedItems<Item> =
	IsAny<Item> extends true
		? unknown
		: true extends HasGroupShape<Item>
			? GroupShapedItemsError
			: unknown;

// The group-shape guard stays outside this union: folding it in breaks the inference of the leaf
// item for grouped data. Groups come first, so TypeScript infers the leaf item, not the group.
export type ComboboxItemsData<Item> =
	| readonly { items: ReadonlyArray<Item> }[]
	| (Extract<Item, { items: ReadonlyArray<unknown> }> extends never ? readonly Item[] : never);

/** The Autocomplete.Root props the value reads. The `value` binding is one of the deps. */
export interface ComboboxAutocompleteValueProps<T extends PlatformTypes> {
	/** The input value the autocomplete starts with while `value` is unset. */
	readonly defaultValue: unknown;
	/** Called with a proposed input value; it may cancel a value the owner holds. */
	readonly onValueChange:
		| ((value: string, details: ComboboxRootChangeEventDetails<T>) => void)
		| undefined;
	/** How the autocomplete filters its list and completes the input. */
	readonly mode: AutocompleteMode | undefined;
	/** Whether the user may not edit the input. */
	readonly readOnly: boolean | undefined;
	/** Turns a highlighted item into the text the input completes to. */
	readonly itemToStringValue: ((item: unknown) => string) | undefined;
}

/** What the value is given once, by its combobox. */
export interface ComboboxAutocompleteValueDeps {
	/** The `value` binding. */
	readonly value: Bound<unknown>;
	/** The platform's scheduler: an owner's new value drops completions until the update settles. */
	readonly scheduler: Scheduler;
}

/** A combobox, as its chips read and drive it. The names are the combobox store's own. */
export interface ComboboxChipComboboxView<T extends PlatformTypes> {
	readonly disabled: boolean;
	readonly readOnly: boolean;
	/** The selected value: the chips' values in multiple mode. */
	readonly value: unknown;
	/** The values of the list as rendered. */
	readonly values: readonly unknown[];
	readonly activeIndex: number | null;
	readonly isItemEqualToValue: ItemEqualityComparer;
	/** Proposes `next` as the selected value. */
	setSelectedValue(next: unknown, details: ComboboxRootChangeEventDetails<T>): boolean;
	/** Clears the highlight, and with `selectedIndex` the selected index. */
	setIndices(indices: {
		activeIndex: null;
		selectedIndex?: null;
		input?: HighlightModality;
		event?: AnyPlatformEvent<T> | undefined;
	}): void;
}

/** The chips a chip sits among, as it reads them. */
export interface ComboboxChipChipsView<T extends PlatformTypes> {
	/** The chips of the Combobox.Chips, in document order. */
	readonly collection: OrderedItems<T>;
}

/** What a chip is given once, when it is built. */
export interface ComboboxChipStoreDeps<T extends PlatformTypes> {
	/** The combobox whose value the chip shows. */
	readonly combobox: ComboboxChipComboboxView<T>;
	/** The chips the chip sits among, which give its index. */
	readonly chips: ComboboxChipChipsView<T>;
}

/** The Combobox.Clear props the store reads. */
export interface ComboboxClearStoreProps {
	/** The `disabled` prop. */
	readonly disabled: boolean;
}

/** A combobox, as its clear button reads and drives it. The names are the store's own. */
export interface ComboboxClearComboboxView<T extends PlatformTypes> {
	readonly disabled: boolean;
	readonly readOnly: boolean;
	readonly open: boolean;
	readonly mode: ComboboxSelectionMode;
	/** The input value as text. */
	readonly inputText: string;
	/** The selected value. */
	readonly value: unknown;
	/** Proposes `next` as the input value. */
	setInputValue(next: string, details: ComboboxRootChangeEventDetails<T>): void;
	/** Proposes `next` as the selected value. */
	setSelectedValue(next: unknown, details: ComboboxRootChangeEventDetails<T>): boolean;
	/** Clears the highlight, and with `selectedIndex` the selected index. */
	setIndices(indices: {
		activeIndex: null;
		selectedIndex?: null;
		event?: AnyPlatformEvent<T> | undefined;
	}): void;
}

/** What a clear button is given once, when it is built. */
export interface ComboboxClearStoreDeps<T extends PlatformTypes> {
	/** The combobox it clears. */
	readonly combobox: ComboboxClearComboboxView<T>;
	/** The platform's scheduler, which times the button's exit. */
	readonly scheduler: Scheduler;
}

/** Which hidden dismiss button of a modal popup: before its content, or after it. */
export type ComboboxDismissPosition = "start" | "end";

/** What the highlight reads of its combobox. The names are the combobox store's own. */
export interface ComboboxHighlightView<T extends PlatformTypes> {
	readonly open: boolean;
	/** Whether the popup is animating out (`ending`). */
	readonly transitionStatus: TransitionStatus;
	readonly inline: boolean;
	readonly autoHighlight: ComboboxAutoHighlightMode;
	readonly mode: ComboboxSelectionMode;
	/** The selected value. */
	readonly value: unknown;
	readonly isItemEqualToValue: ItemEqualityComparer;
	/** Whether the list comes from `items` or `filteredItems` (its values are the filtered ones). */
	readonly derivesList: boolean;
	/** The values of the list as rendered: the filtered ones, or the registered items'. */
	readonly candidates: readonly unknown[];
	/** The input value as text. */
	readonly inputText: string;
	/**
	 * The query a keyboard or pointer highlight follows its item under when the results refresh;
	 * `null` without item data, or while the list is hidden.
	 */
	readonly listQuery: string | null;
	/** The derived list's filtered values. */
	readonly items: { readonly filteredValues: readonly unknown[] };
	/** What the combobox reads from the platform. */
	readonly platformView: ComboboxPlatformView<T>;
	/** The combobox's elements: an inline list highlights while its input holds focus. */
	readonly elements: { readonly input: T["element"] | null };
	/** The highlight is about to move by `input`: the report carries it as its reason. */
	moved(input: HighlightModality, event: AnyPlatformEvent<T> | undefined): void;
}

/** What the highlight is given once, by its combobox. */
export interface ComboboxHighlightDeps<T extends PlatformTypes> {
	/** The combobox it belongs to. */
	readonly combobox: ComboboxHighlightView<T>;
	/** The platform's scheduler: a restore waits a microtask for the items a clear mounts. */
	readonly scheduler: Scheduler;
	/** Where focus is on the platform. */
	readonly focus: FocusFacts<T>;
}

/** A typed or cleared query waiting for the filtered items before it highlights. */
export interface PendingQueryHighlight {
	readonly hasQuery: boolean;
	readonly selection?: boolean | undefined;
	/** The value a selection-driven clear just added, which stays highlighted. */
	toggledValue?: unknown;
}

/** A keyboard or pointer highlight, which follows its item while the query stays. */
export interface HighlightChoice {
	readonly value: unknown;
	readonly index: number;
	readonly query: string;
	/** The selection the highlight was made with. */
	readonly selection: unknown;
}

export type ToString = ((value: unknown) => string) | undefined;

/** The Root props the form reads. */
export interface ComboboxFormProps {
	/** The `name` prop, unless its Field gives one. */
	readonly name: string | undefined;
	/** The `form` prop: the id of the form the inputs belong to. */
	readonly form: string | undefined;
}

/** A combobox, as its form part reads it. The names are the combobox store's own. */
export interface ComboboxFormComboboxView<T extends PlatformTypes> {
	readonly id: string;
	readonly mode: ComboboxSelectionMode;
	readonly disabled: boolean;
	readonly readOnly: boolean;
	/** Whether the combobox takes the user's changes. */
	readonly interactive: boolean;
	readonly inline: boolean;
	readonly inputInsidePopup: boolean;
	/** The input value, which an autocomplete submits. */
	readonly inputValue: unknown;
	/** The selected value. */
	readonly value: unknown;
	/** The serialized selected values (multiple mode). */
	readonly serializedSelection: readonly string[];
	/** The values of the list as rendered. */
	readonly values: readonly unknown[];
	readonly itemToStringValue: ToString;
	readonly itemToStringLabel: ToString;
	/** The element a form submits from: the hidden input, else the input. */
	readonly formElement: T["element"] | null;
	/** The element a field focuses. */
	readonly focusElement: T["element"] | null;
	/** The input value as text. */
	readonly inputText: string;
	readonly isItemEqualToValue: ItemEqualityComparer;
	/** Proposes `next` as the input value (an autocomplete's autofill). */
	setInputValue(next: string, details: ComboboxRootChangeEventDetails<T>): void;
	/** Proposes `next` as the selected value. */
	setSelectedValue(next: unknown, details: ComboboxRootChangeEventDetails<T>): boolean;
}

/** What the form part is given once, by its combobox. */
export interface ComboboxFormDeps<T extends PlatformTypes> {
	/** The combobox it belongs to. */
	readonly combobox: ComboboxFormComboboxView<T>;
	/** The field the combobox is in. */
	readonly field: FieldRootView<T>;
	/** The platform's form service, which submits the owning form. */
	readonly form: FormService<T>;
	/** The selection's field link, which a combobox's field sees. */
	readonly selectionLink: FieldControlLink<T>;
}

/** The Combobox.Group props the store reads. */
export interface ComboboxGroupStoreProps {
	/** The items a `Collection` inside the group renders. */
	readonly items: readonly unknown[] | undefined;
}

/** What a group is given once, when it is built. */
export interface ComboboxGroupStoreDeps {
	/** The id of the label the group assumes before its Combobox.GroupLabel claims one. */
	readonly labelId: string;
}

/** What the press bookkeeping reads of its combobox. */
export interface ComboboxItemPressView {
	readonly open: boolean;
}

/** The Combobox.Item props the store reads. */
export interface ComboboxItemStoreProps {
	/** The item's value. */
	readonly value: unknown;
	/** Whether the item ignores user interaction. */
	readonly disabled: boolean;
	/** The item's index in the list, in place of its place in document order. */
	readonly index: number | undefined;
}

/** A combobox, as its items read it. */
export interface ComboboxItemComboboxView<T extends PlatformTypes> {
	/** The rendered items, in document order, with their values. */
	readonly collection: OrderedItems<T, ComboboxItemFacts>;
	readonly disabled: boolean;
	readonly readOnly: boolean;
	/** How the combobox selects: one value, several, or none. */
	readonly mode: ComboboxSelectionMode;
	/** Whether pressing an item submits the owning form. */
	readonly submitOnItemClick: boolean;
	/** Whether the app virtualizes the items. */
	readonly virtualized: boolean;
	/** The filtered items' values, which a virtualized item finds its index among. */
	readonly items: { readonly filteredValues: readonly unknown[] };
	/** Whether two item values are the same item's. */
	readonly isItemEqualToValue: ItemEqualityComparer;
	/** Whether `itemValue` is selected. */
	isSelected(itemValue: unknown): boolean;
	/** Whether the item at `index` is highlighted. */
	isActive(index: number): boolean;
	/** Selects `itemValue` for a press; `href` is a pressed link's. */
	selectItem(itemValue: unknown, event: AnyPlatformEvent<T>, href: string | null): void;
	/** Submits the combobox's form. */
	submitForm(): void;
}

/** What an item is given once, when it is built. */
export interface ComboboxItemStoreDeps<T extends PlatformTypes> {
	/** The combobox the item belongs to. */
	readonly combobox: ComboboxItemComboboxView<T>;
	/** The presses its items follow together. */
	readonly press: ComboboxItemPress<T>;
}

/** What the items read from their combobox. The names are the combobox store's own. */
export interface ComboboxItemsView {
	readonly isItemEqualToValue: ItemEqualityComparer;
	/** The filter the variant resolved: `null` lets every item through, `undefined` the default. */
	readonly filter: ComboboxFilterFunction | null | undefined;
	/** The query items are filtered with. */
	readonly filterQuery: string;
	/** Whether the query only shows the single selection's label, so nothing is filtered out. */
	readonly bypassFiltering: boolean;
	/** The selected value. */
	readonly value: unknown;
}

/** What the items are given once, by their combobox. */
export interface ComboboxItemsDeps {
	/** The platform's locale service, which the default filter's collator comes from. */
	readonly locale: LocaleService;
}

/** What the selected index reads of its combobox. The names are the combobox store's own. */
export interface ComboboxSelectedIndexView {
	readonly open: boolean;
	readonly inline: boolean;
	/** Whether the Root has `items`. */
	readonly hasItems: boolean;
	/** The values of the list as rendered. */
	readonly values: readonly unknown[];
	/** The query frozen while the popup closes, `null` once released. */
	readonly closeQuery: string | null;
	readonly mode: ComboboxSelectionMode;
	/** The selected value. */
	readonly value: unknown;
	readonly isItemEqualToValue: ItemEqualityComparer;
}

export interface SelectedIndexPhase {
	readonly index: number | null;
	readonly values: readonly unknown[];
	readonly closeQuery: string | null;
	readonly open: boolean;
	readonly value: unknown;
}

/** What the force mount reads of its combobox. The names are the combobox store's own. */
export interface ComboboxForceMountView {
	readonly mode: ComboboxSelectionMode;
	readonly items: { readonly hasItems: boolean };
	/** The values of the list as rendered. */
	readonly values: readonly unknown[];
	readonly itemToStringValue: ((value: unknown) => string) | undefined;
	readonly itemToStringLabel: ((value: unknown) => string) | undefined;
}

/** What the query reads of its combobox. The names are the combobox store's own. */
export interface ComboboxQueryView {
	readonly open: boolean;
}

/** What the query is given once, by its combobox. */
export interface ComboboxQueryDeps {
	/** The component's name, for its development warnings. */
	readonly name: string;
	/** The input value's binding. */
	readonly value: Bound<ComboboxInputValue | undefined>;
	/** The combobox it belongs to. */
	readonly combobox: ComboboxQueryView;
	/** The single selection's label, the input's first value without one of its own. */
	readonly selectedLabel: () => string;
}

export type Details<T extends PlatformTypes> = ComboboxRootChangeEventDetails<T>;

export type OpenDetails<T extends PlatformTypes> = ComboboxRootOpenChangeEventDetails<T>;

/**
 * What Enter or Space on Combobox.Input does: `select` presses the highlighted item, `close` closes
 * with nothing highlighted (a form may submit), `block` only stops the key.
 */
export type ComboboxInputPress = "select" | "close" | "block" | "ignore";

/** What a move on Combobox.Input does: `caret` moves the caret to an end, `to-chips` focuses the last chip. */
export type ComboboxInputMove = "caret" | "to-chips" | "ignore";

/** What a key on Combobox.Input decides with, beside the key itself. */
export interface ComboboxInputKeyView extends Omit<ComboboxInputTextFacts, "disabled"> {
	/** Whether the input and its combobox take user interaction: not disabled or read-only. */
	readonly interactive: boolean;
	/** Whether the combobox is read-only, which still browses its items. */
	readonly readOnly: boolean;
	/** Whether the popup is open. */
	readonly open: boolean;
	/** Whether the list is inline, with no popup to close. */
	readonly inline: boolean;
	/** Whether an item is highlighted. */
	readonly hasHighlight: boolean;
	/** How many values a multiple combobox holds; 0 for any other. */
	readonly selectedCount: number;
}

/** A combobox, as its input's editing reads and drives it. */
export type ComboboxInputEditingView<T extends PlatformTypes> = Pick<
	ComboboxStore<T>,
	| "activeIndex"
	| "autoHighlight"
	| "disabled"
	| "highlight"
	| "inline"
	| "inputInsidePopup"
	| "interactive"
	| "mode"
	| "openOnInputClick"
	| "popup"
	| "readOnly"
	| "selection"
	| "setIndices"
	| "setSelectedValue"
	| "steps"
	| "values"
>;

/** What the platform knows of Combobox.Input when a key goes down on it. */
export interface ComboboxInputTextFacts {
	/** Whether the input itself is disabled. */
	readonly disabled: boolean;
	/** How many chips render beside the input, or `null` outside Combobox.Chips. */
	readonly chips: number | null;
	/** Whether the input holds text. */
	readonly hasText: boolean;
	/** Whether the caret sits at the input's start. */
	readonly caretAtStart: boolean;
	/** Whether the text runs right to left. */
	readonly rtl: boolean;
}

/** What a move on a chip does: to the `previous` or `next` chip, or `open` the popup. */
export type ComboboxChipMove = "previous" | "next" | "open" | "none";

/** Where focus goes from a chip after a key: a chip's index, or `undefined` for the input. */
export type ComboboxChipFocus = number | undefined;

/** What the platform knows of an edit of Combobox.Input's text. */
export interface ComboboxInputEditFacts {
	/** Whether the user typed it, rather than autofill replacing the text. */
	readonly typed: boolean;
	/** Whether the input itself is disabled. */
	readonly disabled: boolean;
}

/** How an input value change came about: `typed` by the user, or an `edit` of the input's own. */
export interface ComboboxInputFacts {
	readonly typed?: boolean | undefined;
	readonly edit?: boolean | undefined;
}

/** A combobox, as its steps read and drive it: its blocks and the state they decide with. */
export type ComboboxStepsComboboxView<T extends PlatformTypes> = Pick<
	ComboboxStore<T>,
	| "activeIndex"
	| "autoHighlight"
	| "candidates"
	| "elements"
	| "expanded"
	| "fieldValue"
	| "highlight"
	| "inline"
	| "inputEditing"
	| "inputInsidePopup"
	| "inputMatchesSelectedValue"
	| "inputQuery"
	| "items"
	| "listQuery"
	| "link"
	| "mode"
	| "openOnInputClick"
	| "platformView"
	| "popup"
	| "query"
	| "selectedLabel"
	| "selection"
	| "setIndices"
>;

/** What the steps are given once, by their combobox. */
export interface ComboboxStepsDeps<T extends PlatformTypes> {
	/** The combobox they belong to. */
	readonly combobox: ComboboxStepsComboboxView<T>;
	/** The platform's event for a change no event caused. */
	readonly changeEvent: () => PlatformEvent<T, typeof REASONS.none>;
}

/** A combobox, as its closed-trigger typeahead reads it. The names are the store's own. */
export interface ComboboxTypeaheadComboboxView<T extends PlatformTypes> {
	/** The rendered items, whose labels are matched without `items`. */
	readonly collection: OrderedItems<T, ComboboxItemFacts>;
	/** The values of the list as rendered. */
	readonly values: readonly unknown[];
	/** Whether the Root has `items`, whose labels are matched. */
	readonly hasItems: boolean;
	readonly activeIndex: number | null;
	readonly selectedIndex: number | null;
	readonly open: boolean;
	/** Whether typing on the closed trigger selects. */
	readonly typeaheadEnabled: boolean;
	/** Turns a value into its label. */
	readonly itemToStringLabel: ((value: unknown) => string) | undefined;
	/** Proposes `value` as the selected value. */
	setSelectedValue(value: unknown, details: ComboboxRootChangeEventDetails<T>): boolean;
}

/** What the typeahead is given once, by its combobox. */
export interface ComboboxTypeaheadDeps<T extends PlatformTypes> {
	/** The combobox it belongs to. */
	readonly combobox: ComboboxTypeaheadComboboxView<T>;
	/** The platform's timers: a typing session times out. */
	readonly scheduler: Scheduler;
}

/** The Root props the navigation reads. */
export interface ComboboxNavigationProps {
	/** Whether the arrows wrap around the ends of the list. */
	readonly loopFocus: boolean | undefined;
	/** Whether the highlight stays when the pointer leaves the list. */
	readonly keepHighlight: boolean | undefined;
	/** Whether the text runs right to left. */
	readonly rtl: boolean;
}

/** A combobox, as its navigation reads it: the state it decides with. */
export type ComboboxNavigationComboboxView<T extends PlatformTypes> = Pick<
	ComboboxStore<T>,
	| "autoHighlight"
	| "candidates"
	| "closeQuery"
	| "collection"
	| "disabled"
	| "elements"
	| "expanded"
	| "grid"
	| "inputInsidePopup"
	| "hasItems"
	| "highlightItemOnHover"
	| "inline"
	| "inputQuery"
	| "inputText"
	| "isItemEqualToValue"
	| "itemHighlighted"
	| "items"
	| "listQuery"
	| "mode"
	| "moved"
	| "open"
	| "platformView"
	| "popup"
	| "transitionStatus"
	| "value"
	| "values"
	| "derivesList"
>;

/** A move of the highlight (`activeIndex`, by `input`) and of the selected index. */
export interface ComboboxIndices<T extends PlatformTypes> {
	readonly activeIndex?: number | null;
	readonly selectedIndex?: number | null;
	readonly input?: HighlightModality;
	readonly event?: AnyPlatformEvent<T> | undefined;
}

/** What the navigation is given once, by its combobox. */
export interface ComboboxNavigationDeps<T extends PlatformTypes> {
	/** The combobox it belongs to. */
	readonly combobox: ComboboxNavigationComboboxView<T>;
	/** The platform's frames and timers. */
	readonly scheduler: Scheduler;
	/** Where focus is on the platform. */
	readonly focus: FocusFacts<T>;
	/** How the platform brings an item into view (focus stays on the input). */
	readonly listFocus: ListFocus<T>;
	/** The platform's event for a change no event caused. */
	readonly changeEvent: () => PlatformEvent<T, typeof REASONS.none>;
}

/** The Combobox.Trigger props the store reads. */
export interface ComboboxTriggerStoreProps {
	/** The `id` prop. */
	readonly id: string | null | undefined;
	/** The `disabled` prop. */
	readonly disabled: boolean;
}

/** A combobox, as its trigger reads it. */
export interface ComboboxTriggerComboboxView {
	/** The combobox's id, which the trigger takes while the input is inside the popup. */
	readonly id: string;
	readonly disabled: boolean;
	readonly readOnly: boolean;
	readonly required: boolean;
	/** Whether the input sits inside the popup: the trigger is then the combobox. */
	readonly inputInsidePopup: boolean;
	readonly mode: ComboboxSelectionMode;
	/** Whether something is selected. */
	readonly hasSelectedValue: boolean;
	readonly open: boolean;
	readonly popupSide: Side | null;
	readonly listEmpty: boolean;
	/** The field's state, which the trigger's styling hooks carry. */
	readonly fieldState: Readonly<FieldRootState>;
	/** The labelable the combobox is in. */
	readonly labelable: LabelableView;
}

/** What a trigger is given once, when it is built. */
export interface ComboboxTriggerStoreDeps {
	/** The combobox the trigger opens. */
	readonly combobox: ComboboxTriggerComboboxView;
	/** The trigger's generated id, which its labelable names when the `id` prop is unset. */
	readonly defaultId: string;
}
