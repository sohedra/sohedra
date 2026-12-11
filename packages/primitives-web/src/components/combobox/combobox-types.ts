import type {
	ComboboxArrowState,
	ComboboxBackdropState,
	ComboboxChipRemoveState,
	ComboboxChipsState,
	ComboboxChipState,
	ComboboxClearState,
	ComboboxCollectionState,
	ComboboxEmptyState,
	ComboboxFilterFunction,
	ComboboxGroupLabelState,
	ComboboxGroupState,
	ComboboxIconState,
	ComboboxInputGroupState,
	ComboboxInputState,
	ComboboxItemCollection,
	ComboboxItemGroup,
	ComboboxItemIndicatorState,
	ComboboxItemState,
	ComboboxLabelState,
	ComboboxListState,
	ComboboxPopupState,
	ComboboxPortalState,
	ComboboxPositionerState,
	ComboboxRootChangeEventDetails as PlatformComboboxRootChangeEventDetails,
	ComboboxRootChangeEventReason,
	ComboboxRootHighlightEventReason,
	ComboboxRootOpenChangeEventDetails as PlatformComboboxRootOpenChangeEventDetails,
	ComboboxRootState,
	ComboboxRowState,
	ComboboxSeparatorState,
	ComboboxStatusState,
	ComboboxTriggerState,
	ComboboxValueState,
	ComboboxStore,
} from "@sohedra/primitives-core/combobox";
import type { OrderedItems } from "@sohedra/primitives-core/foundation/collection";
import type { TextFilter } from "@sohedra/primitives-core/foundation/filter";
import type { Orientation, REASONS, Bound } from "@sohedra/primitives-core/foundation/kernel";
import type { PopupPortalStore } from "@sohedra/primitives-core/foundation/popup";
import type { Component, ComponentInternals, Snippet, SvelteComponent } from "svelte";
import type { HTMLAttributes, HTMLButtonAttributes, HTMLInputAttributes } from "svelte/elements";

import type { FocusTarget } from "../../foundation/focus/index.js";
import type {
	ConstructorOptions,
	NonNativeButtonProps,
	SohedraComponentProps,
	SohedraGenericEventDetails,
	WebTypes,
} from "../../foundation/kernel/index.js";
import type { PortalContainer } from "../../foundation/portal/index.js";
import type {
	Align,
	AnchoredPositionerProps,
	Boundary,
	CollisionAvoidance,
	OffsetFunction,
	Padding,
	Side,
} from "../../foundation/position/index.js";

export type {
	Align,
	Boundary,
	CollisionAvoidance,
	ComboboxArrowState,
	ComboboxBackdropState,
	ComboboxChipRemoveState,
	ComboboxChipsState,
	ComboboxChipState,
	ComboboxClearState,
	ComboboxCollectionState,
	ComboboxEmptyState,
	ComboboxFilterFunction,
	ComboboxGroupLabelState,
	ComboboxGroupState,
	ComboboxIconState,
	ComboboxInputGroupState,
	ComboboxInputState,
	ComboboxItemCollection,
	ComboboxItemGroup,
	ComboboxItemIndicatorState,
	ComboboxItemState,
	ComboboxLabelState,
	ComboboxListState,
	ComboboxPopupState,
	ComboboxPortalState,
	ComboboxPositionerState,
	ComboboxRootChangeEventReason,
	ComboboxRootHighlightEventReason,
	ComboboxRootState,
	ComboboxRowState,
	ComboboxSeparatorState,
	ComboboxStatusState,
	ComboboxTriggerState,
	ComboboxValueState,
	OffsetFunction,
	Padding,
	Side,
};
export type {
	ComboboxPrimitiveValue,
	CreateComboboxItemsOptions,
} from "@sohedra/primitives-core/combobox";

/** Text matching of items against a query (`Combobox.useFilter`). */
export type ComboboxFilter = TextFilter;

/** `Combobox.useFilter`'s options: the collator's, plus the selection it matches against. */
export interface ComboboxFilterOptions extends Intl.CollatorOptions {
	/** The locale to use for string comparison. Defaults to the user's runtime locale. */
	locale?: Intl.LocalesArgument | undefined;
	/** Whether the combobox selects several values. @default false */
	multiple?: boolean | undefined;
	/**
	 * The selected value: while a single combobox's query equals its label, every item matches,
	 * so the list shows everything while the input shows the selection.
	 */
	value?: unknown;
}

/**
 * The details of a change: why and how it happened, and `cancel()` to refuse it. When a popup
 * closes for a reason that names no element, such as Escape or an outside press, `trigger` is the
 * trigger the popup was opened from, as long as it's still in the document.
 */
export type ComboboxRootChangeEventDetails = PlatformComboboxRootChangeEventDetails<WebTypes>;
/** The details of an open change, with `preventUnmountOnClose()`. */
export type ComboboxRootOpenChangeEventDetails =
	PlatformComboboxRootOpenChangeEventDetails<WebTypes>;

interface ComboboxRootHighlightIndex {
	/** The index of the highlighted item among the rendered items, or `-1` when none is highlighted. */
	index: number;
}

/**
 * The details of a highlight change: why it changed, its event, and the highlighted item's index.
 * A pointer's event may be a `MouseEvent` rather than a `PointerEvent`.
 */
export type ComboboxRootHighlightEventDetails =
	| ({
			reason: typeof REASONS.pointer;
			event: MouseEvent | PointerEvent;
	  } & ComboboxRootHighlightIndex)
	| SohedraGenericEventDetails<
			typeof REASONS.keyboard | typeof REASONS.none,
			ComboboxRootHighlightIndex
	  >;

/** What the combobox's value is given as: a list in multiple mode. */
type ComboboxInputValue<Value, Multiple extends boolean | undefined> = Multiple extends true
	? readonly Value[]
	: Value;
/** What `onValueChange` reports: a list in multiple mode, else the value or `null`. */
type ComboboxOutputValue<Value, Multiple extends boolean | undefined> = Multiple extends true
	? Value[]
	: Value | null;

/** Flat or grouped items, or a `createItems()` collection. */
export type ComboboxItems<Item = unknown, Value = Item> =
	| readonly Item[]
	| readonly ComboboxItemGroup<Item>[]
	| ComboboxItemCollection<Item, Value>;

/** The props Combobox.Root and Autocomplete.Root share. */
export interface ComboboxSharedRootProps<Value, Item = Value> {
	/** The combobox's parts. */
	children?: Snippet | undefined;
	/** Identifies the field when a form is submitted. */
	name?: string | undefined;
	/** Identifies the form that owns the internal input. Useful when the combobox is outside it. */
	form?: string | undefined;
	/** The id of the component. */
	id?: string | undefined;
	/** Whether the user must choose a value before submitting a form. @default false */
	required?: boolean | undefined;
	/** Whether the user should be unable to choose a different option from the popup. @default false */
	readOnly?: boolean | undefined;
	/** Whether the component should ignore user interaction. @default false */
	disabled?: boolean | undefined;
	/**
	 * Whether the popup is initially open. To render a controlled popup, use the `open` prop
	 * instead.
	 * @default false
	 */
	defaultOpen?: boolean | undefined;
	/** Whether the popup is currently open (`bind:open`). */
	open?: boolean | undefined;
	/** Event handler called when the popup is opened or closed. */
	onOpenChange?:
		| ((open: boolean, eventDetails: ComboboxRootOpenChangeEventDetails) => void)
		| undefined;
	/** Event handler called after any animations complete when the popup is opened or closed. */
	onOpenChangeComplete?: ((open: boolean) => void) | undefined;
	/** Whether the popup opens when clicking the input. @default true */
	openOnInputClick?: boolean | undefined;
	/**
	 * Whether moving the pointer over items should highlight them. Disabling this prop allows CSS
	 * `:hover` to be differentiated from the `:focus` (`data-highlighted`) state.
	 * @default true
	 */
	highlightItemOnHover?: boolean | undefined;
	/**
	 * Whether to loop keyboard focus back to the input when the end of the list is reached while
	 * using the arrow keys. The first item can then be reached by pressing ArrowDown again from the
	 * input, or the last item by pressing ArrowUp from the input. The input is always included in
	 * the focus loop per ARIA Authoring Practices. When disabled, focus does not move from the last
	 * item on ArrowDown, or from the first on ArrowUp.
	 * @default true
	 */
	loopFocus?: boolean | undefined;
	/** The input value of the combobox (`bind:inputValue`). */
	inputValue?: string | number | readonly string[] | undefined;
	/** Callback fired when the input value of the combobox changes. */
	onInputValueChange?:
		| ((inputValue: string, eventDetails: ComboboxRootChangeEventDetails) => void)
		| undefined;
	/**
	 * The uncontrolled input value when initially rendered. To render a controlled input, use the
	 * `inputValue` prop instead.
	 */
	defaultInputValue?: string | number | readonly string[] | undefined;
	/**
	 * Callback fired when an item is highlighted or unhighlighted. Receives the highlighted item
	 * value (or `undefined` if no item is highlighted) and event details with a `reason`:
	 * `'keyboard'` (keyboard navigation), `'pointer'` (pointer hovering; the event may be a
	 * `MouseEvent` rather than a `PointerEvent`) or `'none'` (another reason, such as typing,
	 * `autoHighlight`, the item list changing, or the popup opening or closing).
	 */
	onItemHighlighted?:
		| ((
				highlightedValue: Value | undefined,
				eventDetails: ComboboxRootHighlightEventDetails,
		  ) => void)
		| undefined;
	/** The hidden input element (`bind:inputRef`). */
	inputRef?: HTMLInputElement | null | undefined;
	/**
	 * Whether list items are presented in a grid layout. When enabled, arrow keys navigate across
	 * rows and columns inferred from DOM rows.
	 * @default false
	 */
	grid?: boolean | undefined;
	/**
	 * The items to be displayed in the list: a flat array of items, an array of groups with items,
	 * or a collection created by `createItems()`, which derives each item's selection value and
	 * label. Nullish entries are not supported: remove them from the data before passing it.
	 */
	items?: ComboboxItems<Item, Value> | undefined;
	/**
	 * Filtered items to display in the list. When provided, the list uses these items instead of
	 * filtering the `items` prop internally. When `items` is also provided, this array must
	 * preserve its flat or grouped structure. With a `createItems()` collection, pass source items
	 * rather than derived values. Use with `Combobox.useFilter()` to filter externally.
	 */
	filteredItems?: readonly Item[] | readonly ComboboxItemGroup<Item>[] | undefined;
	/**
	 * Filter function used to match items vs input query. Receives the source item (the derived
	 * value's item when `items` is a `createItems()` collection). `null` disables filtering.
	 */
	filter?: ComboboxFilterFunction<Item> | null | undefined;
	/** Whether the items are being externally virtualized. @default false */
	virtualized?: boolean | undefined;
	/**
	 * Whether the list is rendered inline without using the component's own popup. Specify `open`
	 * unconditionally with it so the list is considered visible. In a Combobox > Dialog
	 * composition, bind the Combobox's `open` to the Dialog's so the component resets its
	 * transient state (query, highlight, input value) when the dialog closes.
	 * @default false
	 */
	inline?: boolean | undefined;
	/**
	 * Determines if the popup enters a modal state when open.
	 * - `true`: user interaction is limited to the popup: document page scroll is locked and pointer interactions on outside elements are disabled.
	 * - `false`: user interaction with the rest of the document is allowed.
	 * @default false
	 */
	modal?: boolean | undefined;
	/** The maximum number of items to display in the list. @default -1 */
	limit?: number | undefined;
	/** The locale to use for string comparison. Defaults to the user's runtime locale. */
	locale?: Intl.LocalesArgument | undefined;
}

/** The props of Combobox.Root. */
export interface ComboboxRootProps<
	Value = unknown,
	Multiple extends boolean | undefined = false,
	Item = Value,
> extends ComboboxSharedRootProps<Value, Item> {
	/** Whether multiple items can be selected. @default false */
	multiple?: Multiple | undefined;
	/** Provides a hint to the browser for autofill on the hidden input element. */
	autoComplete?: HTMLInputAttributes["autocomplete"] | undefined;
	/**
	 * Whether the first matching item is highlighted automatically while filtering.
	 * @default false
	 */
	autoHighlight?: boolean | undefined;
	/**
	 * When the item values are objects, converts an object value to the string shown in the input.
	 * A `{ value, label }` object uses its label without it. With a `createItems()` collection,
	 * this receives the derived value, and the collection's `getLabel` takes precedence.
	 */
	itemToStringLabel?: ((itemValue: Value) => string) | undefined;
	/**
	 * When the item values are objects, converts an object value to the string a form submits.
	 * A `{ value, label }` object uses its value without it.
	 */
	itemToStringValue?: ((itemValue: Value) => string) | undefined;
	/**
	 * Custom comparison logic used to determine if an item value matches the current selected
	 * value. Useful when item values are objects without matching referentially. Defaults to
	 * `Object.is` comparison.
	 */
	isItemEqualToValue?: ((itemValue: Value, value: Value) => boolean) | undefined;
	/**
	 * The uncontrolled selected value when initially rendered. To render a controlled combobox,
	 * use the `value` prop instead.
	 */
	defaultValue?: ComboboxInputValue<Value, Multiple> | null | undefined;
	/** The selected value of the combobox (`bind:value`). */
	value?: ComboboxInputValue<Value, Multiple> | null | undefined;
	/** Callback fired when the selected value of the combobox changes. */
	onValueChange?:
		| ((
				value: ComboboxOutputValue<Value, Multiple>,
				eventDetails: ComboboxRootChangeEventDetails,
		  ) => void)
		| undefined;
}

/** The imperative actions on `bind:this` of a Combobox.Root. */
export interface ComboboxRootActions {
	/**
	 * Ends the closing phase of the combobox after an externally controlled closing animation
	 * finishes. Call `preventUnmountOnClose()` in `onOpenChange` first.
	 */
	unmount: () => void;
	/** Closes the combobox. */
	close: () => void;
}

/** Combobox.Root as a component type, generic over the value, `multiple` and the item. */
export interface ComboboxRootComponent {
	new <Value = unknown, Multiple extends boolean | undefined = false, Item = Value>(
		options: ConstructorOptions<ComboboxRootProps<Value, Multiple, Item>>,
	): SvelteComponent<ComboboxRootProps<Value, Multiple, Item>> & {
		$$bindings?: "open" | "value" | "inputValue" | "inputRef";
	} & ComboboxRootActions;
	<Value = unknown, Multiple extends boolean | undefined = false, Item = Value>(
		this: void,
		internals: ComponentInternals,
		props: ComboboxRootProps<Value, Multiple, Item>,
	): ReturnType<Component<ComboboxRootProps<Value, Multiple, Item>, ComboboxRootActions>>;
	/** The custom element class, as Svelte's `Component` type declares it. */
	element?: typeof HTMLElement;
	/** The bindable props, as Svelte's `Component` type declares them. */
	z_$$bindings?: "open" | "value" | "inputValue" | "inputRef";
}

/** Combobox.Value as a component type, generic over the value. */
export interface ComboboxValueComponent {
	new <Value = unknown>(
		options: ConstructorOptions<ComboboxValueProps<Value>>,
	): SvelteComponent<ComboboxValueProps<Value>>;
	<Value = unknown>(
		this: void,
		internals: ComponentInternals,
		props: ComboboxValueProps<Value>,
	): ReturnType<Component<ComboboxValueProps<Value>>>;
	/** The custom element class, as Svelte's `Component` type declares it. */
	element?: typeof HTMLElement;
}

/** Combobox.Collection as a component type, generic over the item. */
export interface ComboboxCollectionComponent {
	new <Item = unknown>(
		options: ConstructorOptions<ComboboxCollectionProps<Item>>,
	): SvelteComponent<ComboboxCollectionProps<Item>>;
	<Item = unknown>(
		this: void,
		internals: ComponentInternals,
		props: ComboboxCollectionProps<Item>,
	): ReturnType<Component<ComboboxCollectionProps<Item>>>;
	/** The custom element class, as Svelte's `Component` type declares it. */
	element?: typeof HTMLElement;
}

type DivProps<State> = SohedraComponentProps<HTMLAttributes<HTMLDivElement>, State, HTMLDivElement>;
type SpanProps<State> = SohedraComponentProps<
	HTMLAttributes<HTMLSpanElement>,
	State,
	HTMLSpanElement
>;
type ButtonProps<State> = SohedraComponentProps<HTMLButtonAttributes, State, HTMLButtonElement>;

/** The props of Combobox.Label. */
export interface ComboboxLabelProps extends Omit<DivProps<ComboboxLabelState>, "id"> {}

/** The props of Combobox.Value. */
export interface ComboboxValueProps<Value = unknown> {
	/**
	 * Formats the selected value: a snippet given the value. Treat the value as read-only: in
	 * `multiple` mode it may be a shared frozen array when nothing is selected.
	 */
	children?: Snippet<[selectedValue: Value]> | undefined;
	/**
	 * The placeholder to display when no value is selected. Overridden by `children`, or by a null
	 * item's label in `items`.
	 */
	placeholder?: string | Snippet | undefined;
}

/** The props of Combobox.Input. */
export interface ComboboxInputProps extends SohedraComponentProps<
	HTMLInputAttributes,
	ComboboxInputState,
	HTMLInputElement
> {
	/** Whether the component should ignore user interaction. @default false */
	disabled?: boolean | undefined;
}

/** The props of Combobox.InputGroup. */
export interface ComboboxInputGroupProps extends DivProps<ComboboxInputGroupState> {}

/** The props of Combobox.Trigger. */
export interface ComboboxTriggerProps
	extends NonNativeButtonProps, ButtonProps<ComboboxTriggerState> {
	/**
	 * Whether the component renders a native `<button>` element when replacing it via the `render`
	 * snippet. Set to `false` if the rendered element is not a button (e.g. `<div>`).
	 * @default true
	 */
	nativeButton?: boolean | undefined;
	/** Whether the component should ignore user interaction. @default false */
	disabled?: boolean | undefined;
}

/** The props of Combobox.Clear. */
export interface ComboboxClearProps extends NonNativeButtonProps, ButtonProps<ComboboxClearState> {
	/**
	 * Whether the component renders a native `<button>` element when replacing it via the `render`
	 * snippet. Set to `false` if the rendered element is not a button (e.g. `<div>`).
	 * @default true
	 */
	nativeButton?: boolean | undefined;
	/** Whether the component should ignore user interaction. @default false */
	disabled?: boolean | undefined;
	/** Whether the component should remain mounted in the DOM when not visible. @default false */
	keepMounted?: boolean | undefined;
}

/** The props of Combobox.Icon. */
export interface ComboboxIconProps extends SpanProps<ComboboxIconState> {}

/** The props of Combobox.Chips. */
export interface ComboboxChipsProps extends DivProps<ComboboxChipsState> {}

/** The props of Combobox.Chip. */
export interface ComboboxChipProps extends DivProps<ComboboxChipState> {}

/** The props of Combobox.ChipRemove. */
export interface ComboboxChipRemoveProps
	extends NonNativeButtonProps, ButtonProps<ComboboxChipRemoveState> {
	/**
	 * Whether the component renders a native `<button>` element when replacing it via the `render`
	 * snippet. Set to `false` if the rendered element is not a button (e.g. `<div>`).
	 * @default true
	 */
	nativeButton?: boolean | undefined;
	/** Whether the component should ignore user interaction. @default false */
	disabled?: boolean | undefined;
}

/** The props of Combobox.Portal. */
export interface ComboboxPortalProps extends DivProps<ComboboxPortalState> {
	/** Whether to keep the portal mounted in the DOM while the popup is hidden. @default false */
	keepMounted?: boolean | undefined;
	/** A parent element to render the portal element into. */
	container?: PortalContainer;
}

/** The props of Combobox.Backdrop. */
export interface ComboboxBackdropProps extends DivProps<ComboboxBackdropState> {}

/** The props of Combobox.Positioner. */
export interface ComboboxPositionerProps extends AnchoredPositionerProps<ComboboxPositionerState> {}

/** The props of Combobox.Popup. */
export interface ComboboxPopupProps extends DivProps<ComboboxPopupState> {
	/**
	 * Determines the element to focus when the popup is opened.
	 * - `false`: Do not move focus.
	 * - `true`: Move focus based on the default behavior (first tabbable element or popup).
	 * - an element: Move focus to it.
	 * - `function`: Called with the interaction type (`mouse`, `touch`, `pen`, or `keyboard`).
	 *   Return an element to focus, `true` to use the default behavior, or `false`/`undefined` to
	 *   do nothing.
	 */
	initialFocus?: FocusTarget;
	/**
	 * Determines the element to focus when the popup is closed.
	 * - `false`: Do not move focus.
	 * - `true`: Move focus based on the default behavior (trigger or previously focused element).
	 * - an element: Move focus to it.
	 * - `function`: Called with the interaction type. Return an element to focus, `true` to use the
	 *   default behavior, or `false`/`undefined` to do nothing.
	 */
	finalFocus?: FocusTarget;
}

/** The props of Combobox.Arrow. */
export interface ComboboxArrowProps extends DivProps<ComboboxArrowState> {}

/** The props of Combobox.List. */
export interface ComboboxListProps extends DivProps<ComboboxListState> {}

/** The props of Combobox.Row. */
export interface ComboboxRowProps extends DivProps<ComboboxRowState> {}

/** The props of Combobox.Collection. */
export interface ComboboxCollectionProps<Item = unknown> {
	/** Renders one filtered item (or one item of the enclosing group). */
	children: Snippet<[item: Item, index: number]>;
}

/** The props of Combobox.Item. */
export interface ComboboxItemProps
	extends NonNativeButtonProps, Omit<DivProps<ComboboxItemState>, "id"> {
	/**
	 * The index of the item in the list. Improves performance when specified by avoiding the need
	 * to calculate the index automatically from the DOM.
	 */
	index?: number | undefined;
	/** A unique value that identifies this item. @default null */
	value?: unknown;
	/** Whether the component should ignore user interaction. @default false */
	disabled?: boolean | undefined;
}

/** The props of Combobox.ItemIndicator. */
export interface ComboboxItemIndicatorProps extends SpanProps<ComboboxItemIndicatorState> {
	/** Whether to keep the HTML element in the DOM when the item is not selected. @default false */
	keepMounted?: boolean | undefined;
}

/** The props of Combobox.Group. */
export interface ComboboxGroupProps extends DivProps<ComboboxGroupState> {
	/** Items to be rendered within this group; a `Collection` inside renders them. */
	items?: readonly unknown[] | undefined;
}

/** The props of Combobox.GroupLabel. */
export interface ComboboxGroupLabelProps extends DivProps<ComboboxGroupLabelState> {}

/** The props of Combobox.Separator. */
export interface ComboboxSeparatorProps extends DivProps<ComboboxSeparatorState> {
	/** The orientation of the separator. @default 'horizontal' */
	orientation?: Orientation | undefined;
}

/** The props of Combobox.Empty. */
export interface ComboboxEmptyProps extends DivProps<ComboboxEmptyState> {}

/** The props of Combobox.Status. */
export interface ComboboxStatusProps extends DivProps<ComboboxStatusState> {}

/** A combobox's Portal, as its Positioner reads it. */
export type ComboboxPortalView = Pick<PopupPortalStore<WebTypes>, "keepMounted">;

/** What `useComboboxDismissButton` returns. */
export interface ComboboxDismissButton {
	/** Whether the button renders: while the popup is open. */
	readonly rendered: boolean;
	/** For the `<span>` the button is. It holds an attachment. */
	readonly props: HTMLAttributes<HTMLSpanElement>;
}

/** What `useComboboxHiddenInput` reads, from the Root's options function. */
export interface ComboboxHiddenInputOptions {
	/** The `form` prop: the form the inputs belong to, by id. */
	readonly form: string | undefined;
	/** The `autoComplete` prop. */
	readonly autoComplete: HTMLInputAttributes["autocomplete"] | undefined;
	/** `bind:inputRef`: the single input. */
	readonly inputRef: Bound<HTMLInputElement | null | undefined>;
}

export type Combobox = ComboboxStore<WebTypes>;

/** What a key on the input reads beside the combobox. */
export interface ComboboxInputKeyFacts {
	/** Combobox.Chips' chips, when the input is inside them. */
	readonly chips: OrderedItems<WebTypes> | null;
	/** Whether the input ignores user interaction. */
	readonly disabled: boolean;
	/** Whether the text runs right to left. */
	readonly rtl: boolean;
}
