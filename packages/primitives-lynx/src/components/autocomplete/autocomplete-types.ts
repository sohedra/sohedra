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
import type { LynxElements } from "@sohedra/svelte-lynx";
import type { Component, ComponentConstructorOptions, Snippet, SvelteComponent } from "svelte";

import type { PressableAttributes } from "../../foundation/button/index.js";
import type { TextFilterOptions } from "../../foundation/filter/index.js";
import type { SohedraComponentProps } from "../../foundation/kernel/index.js";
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
	ComboboxSharedRootProps,
	ComboboxStatusProps,
	ComboboxStatusState,
} from "../combobox/combobox-types.js";

export type { AutocompleteMode };
export type {
	ComboboxArrowState as AutocompleteArrowState,
	ComboboxBackdropState as AutocompleteBackdropState,
	ComboboxClearState as AutocompleteClearState,
	ComboboxCollectionState as AutocompleteCollectionState,
	ComboboxEmptyState as AutocompleteEmptyState,
	ComboboxGroupLabelState as AutocompleteGroupLabelState,
	ComboboxGroupState as AutocompleteGroupState,
	ComboboxIconState as AutocompleteIconState,
	InputGroupState as AutocompleteInputGroupState,
	ComboboxInputState as AutocompleteInputState,
	ItemOfNoSelection as AutocompleteItemState,
	ComboboxListState as AutocompleteListState,
	ComboboxPopupState as AutocompletePopupState,
	ComboboxPortalState as AutocompletePortalState,
	ComboboxPositionerState as AutocompletePositionerState,
	ComboboxRowState as AutocompleteRowState,
	ComboboxStatusState as AutocompleteStatusState,
	ComboboxInputState as AutocompleteTriggerState,
};

/** The value of an autocomplete: the input's text. */
export type AutocompleteInputValue = ComboboxInputValue;

/** The state of Autocomplete.Root. */
export interface AutocompleteRootState extends ComboboxRootState {}

/** The state of Autocomplete.Value. */
export interface AutocompleteValueState extends ComboboxValueState {}

/** The state of Autocomplete.InputGroup. */
type InputGroupState = Omit<ComboboxInputState, "required">;

/** The state of Autocomplete.Item: an autocomplete selects nothing. */
type ItemOfNoSelection = Omit<ComboboxItemState, "selected">;

/** Text matching of items against a query (`Autocomplete.useFilter`). */
export type AutocompleteFilter = ComboboxFilter;
/** `Autocomplete.useFilter`'s options: the collator's, and its locale. */
export type AutocompleteFilterOptions = TextFilterOptions;

/** Why the autocomplete opened or closed, or its value changed. */
export type AutocompleteRootChangeEventReason = ComboboxRootChangeEventReason;
/**
 * The details of a change: why and how it happened, and `cancel()` to refuse it. When a popup
 * closes for a reason that names no element, such as Escape or an outside press, `trigger` is the
 * trigger the popup was opened from, as long as it's still there.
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
	 * Whether pressing an item submits the form around the autocomplete. By default it doesn't. Useful when the
	 * autocomplete is used as a single-field form search input.
	 * @default false
	 */
	submitOnItemClick?: boolean | undefined;
	/**
	 * When the item values are objects, converts an object value to the string the input shows and
	 * a form gets.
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
	/** Whether the popup opens when the input is pressed. @default false */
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

type Bindings = "open" | "value";

/** Autocomplete.Root as a component type, generic over the item value (or its groups). */
export interface AutocompleteRootComponent {
	new <Items extends readonly { items: readonly unknown[] }[]>(
		options: ComponentConstructorOptions<AutocompleteGroupedRootProps<Items>>,
	): SvelteComponent<AutocompleteGroupedRootProps<Items>> & {
		$$bindings?: Bindings;
	} & AutocompleteRootActions;
	new <ItemValue = unknown>(
		options: ComponentConstructorOptions<AutocompleteRootProps<ItemValue>>,
	): SvelteComponent<AutocompleteRootProps<ItemValue>> & {
		$$bindings?: Bindings;
	} & AutocompleteRootActions;
	<Items extends readonly { items: readonly unknown[] }[]>(
		internals: unknown,
		props: AutocompleteGroupedRootProps<Items>,
	): ReturnType<Component<AutocompleteGroupedRootProps<Items>, AutocompleteRootActions>>;
	<ItemValue = unknown>(
		internals: unknown,
		props: AutocompleteRootProps<ItemValue>,
	): ReturnType<Component<AutocompleteRootProps<ItemValue>, AutocompleteRootActions>>;
	/** The bindable props, as Svelte's `Component` type declares them. */
	z_$$bindings?: Bindings;
}

/** The props of Autocomplete.Value. */
export interface AutocompleteValueProps extends Omit<
	SohedraComponentProps<LynxElements["text"], AutocompleteValueState>,
	"children"
> {
	/** Formats the input's value: a snippet given it. */
	children?: Snippet<[value: string]> | undefined;
}

/** The props of Autocomplete.Trigger. A desktop's mouse opens the popup at `onmousedown`, before `ontap` tells of a whole click. */
export interface AutocompleteTriggerProps extends SohedraComponentProps<
	PressableAttributes<LynxElements["view"]>,
	ComboboxInputState
> {
	/** Whether the component should ignore user interaction. @default false */
	disabled?: boolean | undefined;
}

/** The props of Autocomplete.InputGroup. */
export interface AutocompleteInputGroupProps extends SohedraComponentProps<
	LynxElements["view"],
	InputGroupState
> {}

/** The props of Autocomplete.Item. */
export interface AutocompleteItemProps extends SohedraComponentProps<
	PressableAttributes<LynxElements["view"]>,
	ItemOfNoSelection
> {
	/**
	 * The index of the item in the list. Saves finding it by the order of the rendered items.
	 */
	index?: number | undefined;
	/** A unique value that identifies this item. @default null */
	value?: unknown;
	/** Whether the component should ignore user interaction. @default false */
	disabled?: boolean | undefined;
}

/** The props of Autocomplete.Input. */
export type AutocompleteInputProps = ComboboxInputProps;
/** The props of Autocomplete.Icon. */
export type AutocompleteIconProps = ComboboxIconProps;
/** The props of Autocomplete.Clear. */
export type AutocompleteClearProps = ComboboxClearProps;
/** The props of Autocomplete.Popup. */
export type AutocompletePopupProps = ComboboxPopupProps;
/** The props of Autocomplete.Positioner. */
export type AutocompletePositionerProps = ComboboxPositionerProps;
/** The props of Autocomplete.List. */
export type AutocompleteListProps = ComboboxListProps;
/** The props of Autocomplete.Row. */
export type AutocompleteRowProps = ComboboxRowProps;
/** The props of Autocomplete.Arrow. */
export type AutocompleteArrowProps = ComboboxArrowProps;
/** The props of Autocomplete.Backdrop. */
export type AutocompleteBackdropProps = ComboboxBackdropProps;
/** The props of Autocomplete.Portal. */
export type AutocompletePortalProps = ComboboxPortalProps;
/** The props of Autocomplete.Group. */
export type AutocompleteGroupProps = ComboboxGroupProps;
/** The props of Autocomplete.GroupLabel. */
export type AutocompleteGroupLabelProps = ComboboxGroupLabelProps;
/** The props of Autocomplete.Empty. */
export type AutocompleteEmptyProps = ComboboxEmptyProps;
/** The props of Autocomplete.Status. */
export type AutocompleteStatusProps = ComboboxStatusProps;
/** The props of Autocomplete.Collection. */
export type AutocompleteCollectionProps<Item = unknown> = ComboboxCollectionProps<Item>;
