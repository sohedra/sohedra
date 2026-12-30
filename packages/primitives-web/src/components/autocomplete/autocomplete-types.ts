import type {
	AutocompleteMode,
	ComboboxFilterFunction,
	ComboboxInputValue,
	ComboboxItemGroup,
	ComboboxItemState,
	ComboboxRootChangeEventReason,
	ComboboxRootHighlightEventReason,
	ComboboxRootState,
	ComboboxValueState,
} from "@sohedra/primitives-core/combobox";
import type { Component, ComponentInternals, Snippet, SvelteComponent } from "svelte";
import type { HTMLAttributes, HTMLButtonAttributes } from "svelte/elements";

import type { TextFilterOptions } from "../../foundation/filter/index.js";
import type {
	ConstructorOptions,
	NonNativeButtonProps,
	SohedraComponentProps,
} from "../../foundation/kernel/index.js";
import type {
	ComboboxArrowProps,
	ComboboxArrowState,
	ComboboxBackdropProps,
	ComboboxBackdropState,
	ComboboxClearProps,
	ComboboxClearState,
	ComboboxCollectionProps,
	ComboboxCollectionState,
	ComboboxEmptyProps,
	ComboboxEmptyState,
	ComboboxFilter,
	ComboboxGroupLabelProps,
	ComboboxGroupLabelState,
	ComboboxGroupProps,
	ComboboxGroupState,
	ComboboxIconProps,
	ComboboxIconState,
	ComboboxInputProps,
	ComboboxInputState,
	ComboboxListProps,
	ComboboxListState,
	ComboboxPopupProps,
	ComboboxPopupState,
	ComboboxPortalProps,
	ComboboxPortalState,
	ComboboxPositionerProps,
	ComboboxPositionerState,
	ComboboxRootChangeEventDetails,
	ComboboxRootHighlightEventDetails,
	ComboboxRootOpenChangeEventDetails,
	ComboboxRowProps,
	ComboboxRowState,
	ComboboxSeparatorProps,
	ComboboxSeparatorState,
	ComboboxSharedRootProps,
	ComboboxStatusProps,
	ComboboxStatusState,
} from "../combobox/combobox-types.js";

export type { AutocompleteMode };

/** The value of an autocomplete: the input's text. */
export type AutocompleteInputValue = ComboboxInputValue;

/** The state of Autocomplete.Root. */
export interface AutocompleteRootState extends ComboboxRootState {}

/** The state of Autocomplete.Value. */
export interface AutocompleteValueState extends ComboboxValueState {}

/** The state of Autocomplete.Trigger. */
export interface AutocompleteTriggerState extends ComboboxInputState {}

/** The state of Autocomplete.InputGroup. */
export interface AutocompleteInputGroupState extends Omit<ComboboxInputState, "required"> {}

/** The state of Autocomplete.Item: an autocomplete selects nothing. */
export interface AutocompleteItemState extends Omit<ComboboxItemState, "selected"> {}

/** Text matching of items against a query (`Autocomplete.useFilter`). */
export type AutocompleteFilter = ComboboxFilter;
/** `Autocomplete.useFilter`'s options: the collator's, and its locale. */
export type AutocompleteFilterOptions = TextFilterOptions;

/** Why the autocomplete opened or closed, or its value changed. */
export type AutocompleteRootChangeEventReason = ComboboxRootChangeEventReason;
/**
 * The details of a change: why and how it happened, and `cancel()` to refuse it. When a popup
 * closes for a reason that names no element, such as Escape or an outside press, `trigger` is the
 * trigger the popup was opened from, as long as it's still in the document.
 */
export type AutocompleteRootChangeEventDetails = ComboboxRootChangeEventDetails;
/** The details of an open change, with `preventUnmountOnClose()`. */
export type AutocompleteRootOpenChangeEventDetails = ComboboxRootOpenChangeEventDetails;
/** Why the highlighted item changed: a key, the pointer, or another reason. */
export type AutocompleteRootHighlightEventReason = ComboboxRootHighlightEventReason;
/** The details of a highlight change. */
export type AutocompleteRootHighlightEventDetails = ComboboxRootHighlightEventDetails;

/** The props of Autocomplete.Root. */
export interface AutocompleteRootProps<ItemValue = unknown> extends Omit<
	ComboboxSharedRootProps<ItemValue, ItemValue>,
	| "inputValue"
	| "defaultInputValue"
	| "onInputValueChange"
	| "items"
	| "filteredItems"
	| "filter"
	| "onOpenChange"
	| "openOnInputClick"
	| "onItemHighlighted"
> {
	/** The items to be displayed in the list: a flat array of items, or an array of groups. */
	items?: readonly ItemValue[] | readonly ComboboxItemGroup<ItemValue>[] | undefined;
	/**
	 * Filtered items to display in the list. When provided, the list uses these items instead of
	 * filtering the `items` prop internally.
	 */
	filteredItems?: readonly ItemValue[] | readonly ComboboxItemGroup<ItemValue>[] | undefined;
	/** Filter function used to match items vs input query. `null` disables filtering. */
	filter?: ComboboxFilterFunction<ItemValue> | null | undefined;
	/**
	 * Controls how the autocomplete behaves with respect to list filtering and inline
	 * autocompletion.
	 * - `list`: items are dynamically filtered based on the input value. The input value doesn't
	 *   change based on the active item.
	 * - `both`: items are dynamically filtered based on the input value, which temporarily changes
	 *   based on the active item (inline autocompletion).
	 * - `inline`: items are static (not filtered), and the input value temporarily changes based on
	 *   the active item (inline autocompletion).
	 * - `none`: items are static (not filtered), and the input value doesn't change based on the
	 *   active item.
	 * @default 'list'
	 */
	mode?: AutocompleteMode | undefined;
	/**
	 * Whether the first matching item is highlighted automatically: `true` while filtering,
	 * `'always'` as soon as the list opens.
	 * @default false
	 */
	autoHighlight?: boolean | "always" | undefined;
	/**
	 * Whether the highlighted item stays highlighted when the pointer leaves the list.
	 * @default false
	 */
	keepHighlight?: boolean | undefined;
	/**
	 * The uncontrolled input value of the autocomplete when it's initially rendered. To render a
	 * controlled autocomplete, use the `value` prop instead.
	 */
	defaultValue?: AutocompleteInputValue | null | undefined;
	/** The input value of the autocomplete (`bind:value`). */
	value?: AutocompleteInputValue | null | undefined;
	/** Callback fired when the input value of the autocomplete changes. */
	onValueChange?:
		| ((value: string, eventDetails: AutocompleteRootChangeEventDetails) => void)
		| undefined;
	/**
	 * Whether clicking an item should submit the autocomplete's owning form. By default, clicking
	 * an item via a pointer or Enter key does not submit the owning form. Useful when the
	 * autocomplete is used as a single-field form search input.
	 * @default false
	 */
	submitOnItemClick?: boolean | undefined;
	/**
	 * When the item values are objects, converts an object value to the string the input shows and
	 * submits.
	 */
	itemToStringValue?: ((itemValue: ItemValue) => string) | undefined;
	/** Event handler called when the popup is opened or closed. */
	onOpenChange?:
		| ((open: boolean, eventDetails: AutocompleteRootOpenChangeEventDetails) => void)
		| undefined;
	/**
	 * Callback fired when an item is highlighted or unhighlighted. Receives the highlighted item
	 * value (or `undefined` if no item is highlighted) and event details with a `reason`.
	 */
	onItemHighlighted?:
		| ((
				highlightedValue: ItemValue | undefined,
				eventDetails: AutocompleteRootHighlightEventDetails,
		  ) => void)
		| undefined;
	/** Whether the popup opens when clicking the input. @default false */
	openOnInputClick?: boolean | undefined;
}

/** The imperative actions on `bind:this` of an Autocomplete.Root. */
export interface AutocompleteRootActions {
	/**
	 * Ends the closing phase of the autocomplete after an externally controlled closing animation
	 * finishes. Call `preventUnmountOnClose()` in `onOpenChange` first.
	 */
	unmount: () => void;
	/** Closes the autocomplete. */
	close: () => void;
}

/** The props of an Autocomplete.Root whose `items` are groups, which name the item type. */
export type AutocompleteGroupedRootProps<Items extends readonly { items: readonly unknown[] }[]> =
	Omit<AutocompleteRootProps<Items[number]["items"][number]>, "items"> & {
		items: Items;
	};

type Bindings = "open" | "value" | "inputRef";

/** Autocomplete.Root as a component type, generic over the item value (or its groups). */
export interface AutocompleteRootComponent {
	new <Items extends readonly { items: readonly unknown[] }[]>(
		options: ConstructorOptions<AutocompleteGroupedRootProps<Items>>,
	): SvelteComponent<AutocompleteGroupedRootProps<Items>> & {
		$$bindings?: Bindings;
	} & AutocompleteRootActions;
	new <ItemValue = unknown>(
		options: ConstructorOptions<AutocompleteRootProps<ItemValue>>,
	): SvelteComponent<AutocompleteRootProps<ItemValue>> & {
		$$bindings?: Bindings;
	} & AutocompleteRootActions;
	<Items extends readonly { items: readonly unknown[] }[]>(
		this: void,
		internals: ComponentInternals,
		props: AutocompleteGroupedRootProps<Items>,
	): ReturnType<Component<AutocompleteGroupedRootProps<Items>, AutocompleteRootActions>>;
	<ItemValue = unknown>(
		this: void,
		internals: ComponentInternals,
		props: AutocompleteRootProps<ItemValue>,
	): ReturnType<Component<AutocompleteRootProps<ItemValue>, AutocompleteRootActions>>;
	/** The custom element class, as Svelte's `Component` type declares it. */
	element?: typeof HTMLElement;
	/** The bindable props, as Svelte's `Component` type declares them. */
	z_$$bindings?: Bindings;
}

type DivProps<State> = SohedraComponentProps<HTMLAttributes<HTMLDivElement>, State, HTMLDivElement>;
type ButtonProps<State> = SohedraComponentProps<HTMLButtonAttributes, State, HTMLButtonElement>;

/** The props of Autocomplete.Value. */
export interface AutocompleteValueProps {
	/** Formats the input's value: a snippet given it. */
	children?: Snippet<[value: string]> | undefined;
}

/** The props of Autocomplete.Trigger. */
export interface AutocompleteTriggerProps
	extends NonNativeButtonProps, ButtonProps<AutocompleteTriggerState> {
	/**
	 * Whether the component renders a native `<button>` element when replacing it via the `render`
	 * snippet. Set to `false` if the rendered element is not a button (e.g. `<div>`).
	 * @default true
	 */
	nativeButton?: boolean | undefined;
	/** Whether the component should ignore user interaction. @default false */
	disabled?: boolean | undefined;
}

/** The props of Autocomplete.InputGroup. */
export interface AutocompleteInputGroupProps extends DivProps<AutocompleteInputGroupState> {}

/** The props of Autocomplete.Item. */
export interface AutocompleteItemProps
	extends NonNativeButtonProps, Omit<DivProps<AutocompleteItemState>, "id"> {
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

/** The state of Autocomplete.Separator. */
export type AutocompleteSeparatorState = ComboboxSeparatorState;
/** The props of Autocomplete.Separator. */
export type AutocompleteSeparatorProps = ComboboxSeparatorProps;
/** The state of Autocomplete.Input. */
export type AutocompleteInputState = ComboboxInputState;
/** The props of Autocomplete.Input. */
export type AutocompleteInputProps = ComboboxInputProps;
/** The state of Autocomplete.Icon. */
export type AutocompleteIconState = ComboboxIconState;
/** The props of Autocomplete.Icon. */
export type AutocompleteIconProps = ComboboxIconProps;
/** The state of Autocomplete.Clear. */
export type AutocompleteClearState = ComboboxClearState;
/** The props of Autocomplete.Clear. */
export type AutocompleteClearProps = ComboboxClearProps;
/** The state of Autocomplete.Popup. */
export type AutocompletePopupState = ComboboxPopupState;
/** The props of Autocomplete.Popup. */
export type AutocompletePopupProps = ComboboxPopupProps;
/** The state of Autocomplete.Positioner. */
export type AutocompletePositionerState = ComboboxPositionerState;
/** The props of Autocomplete.Positioner. */
export type AutocompletePositionerProps = ComboboxPositionerProps;
/** The state of Autocomplete.List. */
export type AutocompleteListState = ComboboxListState;
/** The props of Autocomplete.List. */
export type AutocompleteListProps = ComboboxListProps;
/** The state of Autocomplete.Row. */
export type AutocompleteRowState = ComboboxRowState;
/** The props of Autocomplete.Row. */
export type AutocompleteRowProps = ComboboxRowProps;
/** The state of Autocomplete.Arrow. */
export type AutocompleteArrowState = ComboboxArrowState;
/** The props of Autocomplete.Arrow. */
export type AutocompleteArrowProps = ComboboxArrowProps;
/** The state of Autocomplete.Backdrop. */
export type AutocompleteBackdropState = ComboboxBackdropState;
/** The props of Autocomplete.Backdrop. */
export type AutocompleteBackdropProps = ComboboxBackdropProps;
/** The state of Autocomplete.Portal. */
export type AutocompletePortalState = ComboboxPortalState;
/** The props of Autocomplete.Portal. */
export type AutocompletePortalProps = ComboboxPortalProps;
/** The state of Autocomplete.Group. */
export type AutocompleteGroupState = ComboboxGroupState;
/** The props of Autocomplete.Group. */
export type AutocompleteGroupProps = ComboboxGroupProps;
/** The state of Autocomplete.GroupLabel. */
export type AutocompleteGroupLabelState = ComboboxGroupLabelState;
/** The props of Autocomplete.GroupLabel. */
export type AutocompleteGroupLabelProps = ComboboxGroupLabelProps;
/** The state of Autocomplete.Empty. */
export type AutocompleteEmptyState = ComboboxEmptyState;
/** The props of Autocomplete.Empty. */
export type AutocompleteEmptyProps = ComboboxEmptyProps;
/** The state of Autocomplete.Status. */
export type AutocompleteStatusState = ComboboxStatusState;
/** The props of Autocomplete.Status. */
export type AutocompleteStatusProps = ComboboxStatusProps;
/** The state of Autocomplete.Collection. */
export type AutocompleteCollectionState = ComboboxCollectionState;
/** The props of Autocomplete.Collection. */
export type AutocompleteCollectionProps<Item = unknown> = ComboboxCollectionProps<Item>;
