// Autocomplete is Combobox's parts under its own names, with its own Root and Value: the Root
// builds the combobox store's `autocomplete` variant.
import type { Component } from "svelte";

import * as Combobox from "../combobox/combobox-parts.js";
import AutocompleteRoot from "./autocomplete-root.svelte";
import type {
	AutocompleteArrowProps,
	AutocompleteArrowState,
	AutocompleteBackdropProps,
	AutocompleteBackdropState,
	AutocompleteClearProps,
	AutocompleteClearState,
	AutocompleteCollectionProps,
	AutocompleteCollectionState,
	AutocompleteEmptyProps,
	AutocompleteEmptyState,
	AutocompleteGroupLabelProps,
	AutocompleteGroupLabelState,
	AutocompleteGroupProps,
	AutocompleteGroupState,
	AutocompleteIconProps,
	AutocompleteIconState,
	AutocompleteInputGroupProps,
	AutocompleteInputGroupState,
	AutocompleteInputProps,
	AutocompleteInputState,
	AutocompleteItemProps,
	AutocompleteItemState,
	AutocompleteListProps,
	AutocompleteListState,
	AutocompletePopupProps,
	AutocompletePopupState,
	AutocompletePortalProps,
	AutocompletePortalState,
	AutocompletePositionerProps,
	AutocompletePositionerState,
	AutocompleteRootActions,
	AutocompleteRootChangeEventDetails,
	AutocompleteRootChangeEventReason,
	AutocompleteRootComponent,
	AutocompleteRootHighlightEventDetails,
	AutocompleteRootHighlightEventReason,
	AutocompleteRootOpenChangeEventDetails,
	AutocompleteRootProps,
	AutocompleteRootState,
	AutocompleteRowProps,
	AutocompleteRowState,
	AutocompleteSeparatorProps,
	AutocompleteSeparatorState,
	AutocompleteStatusProps,
	AutocompleteStatusState,
	AutocompleteTriggerProps,
	AutocompleteTriggerState,
	AutocompleteValueProps,
	AutocompleteValueState,
} from "./autocomplete-types.js";
import AutocompleteValue from "./autocomplete-value.svelte";

/** Groups all parts of the autocomplete. Doesn't render its own HTML element. */
// Boundary: the grouped overload infers the item type from `items`; the component is the same.
export const Root = AutocompleteRoot as AutocompleteRootComponent;
export declare namespace Root {
	export type State = AutocompleteRootState;
	export type Props<ItemValue = unknown> = AutocompleteRootProps<ItemValue>;
	export type Actions = AutocompleteRootActions;
	export type ChangeEventReason = AutocompleteRootChangeEventReason;
	export type ChangeEventDetails = AutocompleteRootChangeEventDetails;
	export type OpenChangeEventDetails = AutocompleteRootOpenChangeEventDetails;
	export type HighlightEventReason = AutocompleteRootHighlightEventReason;
	export type HighlightEventDetails = AutocompleteRootHighlightEventDetails;
}

/** The current value of the autocomplete. Doesn't render its own HTML element. */
export const Value = AutocompleteValue;
export declare namespace Value {
	export type State = AutocompleteValueState;
	export type Props = AutocompleteValueProps;
}

/** A button that opens the popup. Renders a `<button>` element. */
export const Trigger: Component<AutocompleteTriggerProps, {}, "ref"> = Combobox.Trigger;
export declare namespace Trigger {
	export type State = AutocompleteTriggerState;
	export type Props = AutocompleteTriggerProps;
}

/** A wrapper for the input and its associated controls. Renders a `<div>` element. */
export const InputGroup: Component<AutocompleteInputGroupProps, {}, "ref"> = Combobox.InputGroup;
export declare namespace InputGroup {
	export type State = AutocompleteInputGroupState;
	export type Props = AutocompleteInputGroupProps;
}

/** An individual item in the list. Renders a `<div>` element. */
export const Item: Component<AutocompleteItemProps, {}, "ref"> = Combobox.Item;
export declare namespace Item {
	export type State = AutocompleteItemState;
	export type Props = AutocompleteItemProps;
}

/** A text input to search for items in the list. Renders an `<input>` element. */
export const Input = Combobox.Input;
export declare namespace Input {
	export type State = AutocompleteInputState;
	export type Props = AutocompleteInputProps;
}

/** An icon that indicates that the trigger button opens the popup. Renders a `<span>` element. */
export const Icon = Combobox.Icon;
export declare namespace Icon {
	export type State = AutocompleteIconState;
	export type Props = AutocompleteIconProps;
}

/** Clears the value when clicked. Renders a `<button>` element. */
export const Clear = Combobox.Clear;
export declare namespace Clear {
	export type State = AutocompleteClearState;
	export type Props = AutocompleteClearProps;
}

/** A list container for the items. Renders a `<div>` element. */
export const List = Combobox.List;
export declare namespace List {
	export type State = AutocompleteListState;
	export type Props = AutocompleteListProps;
}

/** Displays a status message announced politely to screen readers. Renders a `<div>` element. */
export const Status = Combobox.Status;
export declare namespace Status {
	export type State = AutocompleteStatusState;
	export type Props = AutocompleteStatusProps;
}

/** A portal element that moves the popup to a different part of the DOM. Renders a `<div>` element. */
export const Portal = Combobox.Portal;
export declare namespace Portal {
	export type State = AutocompletePortalState;
	export type Props = AutocompletePortalProps;
}

/** An overlay displayed beneath the popup. Renders a `<div>` element. */
export const Backdrop = Combobox.Backdrop;
export declare namespace Backdrop {
	export type State = AutocompleteBackdropState;
	export type Props = AutocompleteBackdropProps;
}

/** Positions the popup against the input. Renders a `<div>` element. */
export const Positioner = Combobox.Positioner;
export declare namespace Positioner {
	export type State = AutocompletePositionerState;
	export type Props = AutocompletePositionerProps;
}

/** A container for the list. Renders a `<div>` element. */
export const Popup = Combobox.Popup;
export declare namespace Popup {
	export type State = AutocompletePopupState;
	export type Props = AutocompletePopupProps;
}

/** Displays an element positioned against the anchor. Renders a `<div>` element. */
export const Arrow = Combobox.Arrow;
export declare namespace Arrow {
	export type State = AutocompleteArrowState;
	export type Props = AutocompleteArrowProps;
}

/** Groups related items with the corresponding label. Renders a `<div>` element. */
export const Group = Combobox.Group;
export declare namespace Group {
	export type State = AutocompleteGroupState;
	export type Props = AutocompleteGroupProps;
}

/** An accessible label that is automatically associated with its parent group. Renders a `<div>` element. */
export const GroupLabel = Combobox.GroupLabel;
export declare namespace GroupLabel {
	export type State = AutocompleteGroupLabelState;
	export type Props = AutocompleteGroupLabelProps;
}

/** Displays a single row of items in a grid list. Renders a `<div>` element. */
export const Row = Combobox.Row;
export declare namespace Row {
	export type State = AutocompleteRowState;
	export type Props = AutocompleteRowProps;
}

/** Renders filtered list items. Doesn't render its own HTML element. */
export const Collection = Combobox.Collection;
export declare namespace Collection {
	export type State = AutocompleteCollectionState;
	export type Props = AutocompleteCollectionProps;
}

/** Renders its children only when the list is empty. Renders a `<div>` element. */
export const Empty = Combobox.Empty;
export declare namespace Empty {
	export type State = AutocompleteEmptyState;
	export type Props = AutocompleteEmptyProps;
}

/** A visual separator between items or groups. Renders a `<div>` element. */
export const Separator = Combobox.Separator;
export declare namespace Separator {
	export type State = AutocompleteSeparatorState;
	export type Props = AutocompleteSeparatorProps;
}

/**
 * Returns text filters for the autocomplete's `filter`: by default they ignore case, accents and
 * punctuation.
 */
export { useTextFilter as useFilter } from "../../foundation/filter/index.js";
/** Returns the filtered items of the enclosing root, as `current`. */
export { useComboboxFilteredItems as useFilteredItems } from "../combobox/combobox-filtered-items.js";
