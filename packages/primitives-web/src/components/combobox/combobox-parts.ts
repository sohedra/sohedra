// Combobox's public namespace: its parts, `useFilter`, `useFilteredItems` and `createItems`.
import ComboboxArrow from "./combobox-arrow.svelte";
import ComboboxBackdrop from "./combobox-backdrop.svelte";
import ComboboxChipRemove from "./combobox-chip-remove.svelte";
import ComboboxChip from "./combobox-chip.svelte";
import ComboboxChips from "./combobox-chips.svelte";
import ComboboxClear from "./combobox-clear.svelte";
import ComboboxCollection from "./combobox-collection.svelte";
import ComboboxEmpty from "./combobox-empty.svelte";
import ComboboxGroupLabel from "./combobox-group-label.svelte";
import ComboboxGroup from "./combobox-group.svelte";
import ComboboxIcon from "./combobox-icon.svelte";
import ComboboxInputGroup from "./combobox-input-group.svelte";
import ComboboxInput from "./combobox-input.svelte";
import ComboboxItemIndicator from "./combobox-item-indicator.svelte";
import ComboboxItem from "./combobox-item.svelte";
import ComboboxLabel from "./combobox-label.svelte";
import ComboboxList from "./combobox-list.svelte";
import ComboboxPopup from "./combobox-popup.svelte";
import ComboboxPortal from "./combobox-portal.svelte";
import ComboboxPositioner from "./combobox-positioner.svelte";
import ComboboxRoot from "./combobox-root.svelte";
import ComboboxRow from "./combobox-row.svelte";
import ComboboxSeparator from "./combobox-separator.svelte";
import ComboboxStatus from "./combobox-status.svelte";
import ComboboxTrigger from "./combobox-trigger.svelte";
import type {
	ComboboxArrowProps,
	ComboboxArrowState,
	ComboboxBackdropProps,
	ComboboxBackdropState,
	ComboboxChipProps,
	ComboboxChipRemoveProps,
	ComboboxChipRemoveState,
	ComboboxChipState,
	ComboboxChipsProps,
	ComboboxChipsState,
	ComboboxClearProps,
	ComboboxClearState,
	ComboboxCollectionComponent,
	ComboboxCollectionProps,
	ComboboxCollectionState,
	ComboboxEmptyProps,
	ComboboxEmptyState,
	ComboboxGroupLabelProps,
	ComboboxGroupLabelState,
	ComboboxGroupProps,
	ComboboxGroupState,
	ComboboxIconProps,
	ComboboxIconState,
	ComboboxInputGroupProps,
	ComboboxInputGroupState,
	ComboboxInputProps,
	ComboboxInputState,
	ComboboxItemIndicatorProps,
	ComboboxItemIndicatorState,
	ComboboxItemProps,
	ComboboxItemState,
	ComboboxLabelProps,
	ComboboxLabelState,
	ComboboxListProps,
	ComboboxListState,
	ComboboxPopupProps,
	ComboboxPopupState,
	ComboboxPortalProps,
	ComboboxPortalState,
	ComboboxPositionerProps,
	ComboboxPositionerState,
	ComboboxRootActions,
	ComboboxRootChangeEventDetails,
	ComboboxRootChangeEventReason,
	ComboboxRootComponent,
	ComboboxRootHighlightEventDetails,
	ComboboxRootHighlightEventReason,
	ComboboxRootOpenChangeEventDetails,
	ComboboxRootProps,
	ComboboxRootState,
	ComboboxRowProps,
	ComboboxRowState,
	ComboboxSeparatorProps,
	ComboboxSeparatorState,
	ComboboxStatusProps,
	ComboboxStatusState,
	ComboboxTriggerProps,
	ComboboxTriggerState,
	ComboboxValueComponent,
	ComboboxValueProps,
	ComboboxValueState,
} from "./combobox-types.js";
import ComboboxValue from "./combobox-value.svelte";

/** Groups all parts of the combobox. Doesn't render its own HTML element, except the hidden inputs. */
export const Root: ComboboxRootComponent = ComboboxRoot;
export declare namespace Root {
	export type State = ComboboxRootState;
	export type Props<
		Value = unknown,
		Multiple extends boolean | undefined = false,
		Item = Value,
	> = ComboboxRootProps<Value, Multiple, Item>;
	export type Actions = ComboboxRootActions;
	export type ChangeEventReason = ComboboxRootChangeEventReason;
	export type ChangeEventDetails = ComboboxRootChangeEventDetails;
	export type OpenChangeEventDetails = ComboboxRootOpenChangeEventDetails;
	export type HighlightEventReason = ComboboxRootHighlightEventReason;
	export type HighlightEventDetails = ComboboxRootHighlightEventDetails;
}

/** An accessible label that is automatically associated with the combobox trigger. Renders a `<div>` element. */
export const Label = ComboboxLabel;
export declare namespace Label {
	export type State = ComboboxLabelState;
	export type Props = ComboboxLabelProps;
}

/** The current value of the combobox. Doesn't render its own HTML element. */
export const Value: ComboboxValueComponent = ComboboxValue;
export declare namespace Value {
	export type State = ComboboxValueState;
	export type Props<Value = unknown> = ComboboxValueProps<Value>;
}

/** A text input to search for items in the list. Renders an `<input>` element. */
export const Input = ComboboxInput;
export declare namespace Input {
	export type State = ComboboxInputState;
	export type Props = ComboboxInputProps;
}

/** A wrapper for the input and its associated controls. Renders a `<div>` element. */
export const InputGroup = ComboboxInputGroup;
export declare namespace InputGroup {
	export type State = ComboboxInputGroupState;
	export type Props = ComboboxInputGroupProps;
}

/** A button that opens the popup. Renders a `<button>` element. */
export const Trigger = ComboboxTrigger;
export declare namespace Trigger {
	export type State = ComboboxTriggerState;
	export type Props = ComboboxTriggerProps;
}

/** A list container for the items. Renders a `<div>` element. */
export const List = ComboboxList;
export declare namespace List {
	export type State = ComboboxListState;
	export type Props = ComboboxListProps;
}

/** Displays a status message whose content changes are announced politely to screen readers. Renders a `<div>` element. */
export const Status = ComboboxStatus;
export declare namespace Status {
	export type State = ComboboxStatusState;
	export type Props = ComboboxStatusProps;
}

/** A portal element that moves the popup to a different part of the DOM. Renders a `<div>` element. */
export const Portal = ComboboxPortal;
export declare namespace Portal {
	export type State = ComboboxPortalState;
	export type Props = ComboboxPortalProps;
}

/** An overlay displayed beneath the popup. Renders a `<div>` element. */
export const Backdrop = ComboboxBackdrop;
export declare namespace Backdrop {
	export type State = ComboboxBackdropState;
	export type Props = ComboboxBackdropProps;
}

/** Positions the popup against the input. Renders a `<div>` element. */
export const Positioner = ComboboxPositioner;
export declare namespace Positioner {
	export type State = ComboboxPositionerState;
	export type Props = ComboboxPositionerProps;
}

/** A container for the list. Renders a `<div>` element. */
export const Popup = ComboboxPopup;
export declare namespace Popup {
	export type State = ComboboxPopupState;
	export type Props = ComboboxPopupProps;
}

/** Displays an element positioned against the anchor. Renders a `<div>` element. */
export const Arrow = ComboboxArrow;
export declare namespace Arrow {
	export type State = ComboboxArrowState;
	export type Props = ComboboxArrowProps;
}

/** An icon that indicates that the trigger button opens the popup. Renders a `<span>` element. */
export const Icon = ComboboxIcon;
export declare namespace Icon {
	export type State = ComboboxIconState;
	export type Props = ComboboxIconProps;
}

/** Groups related items with the corresponding label. Renders a `<div>` element. */
export const Group = ComboboxGroup;
export declare namespace Group {
	export type State = ComboboxGroupState;
	export type Props = ComboboxGroupProps;
}

/** An accessible label that is automatically associated with its parent group. Renders a `<div>` element. */
export const GroupLabel = ComboboxGroupLabel;
export declare namespace GroupLabel {
	export type State = ComboboxGroupLabelState;
	export type Props = ComboboxGroupLabelProps;
}

/** An individual item in the list. Renders a `<div>` element. */
export const Item = ComboboxItem;
export declare namespace Item {
	export type State = ComboboxItemState;
	export type Props = ComboboxItemProps;
}

/** Indicates whether the item is selected. Renders a `<span>` element. */
export const ItemIndicator = ComboboxItemIndicator;
export declare namespace ItemIndicator {
	export type State = ComboboxItemIndicatorState;
	export type Props = ComboboxItemIndicatorProps;
}

/** A container for the chips in a multiselectable input. Renders a `<div>` element. */
export const Chips = ComboboxChips;
export declare namespace Chips {
	export type State = ComboboxChipsState;
	export type Props = ComboboxChipsProps;
}

/** An individual chip that represents a value in a multiselectable input. Renders a `<div>` element. */
export const Chip = ComboboxChip;
export declare namespace Chip {
	export type State = ComboboxChipState;
	export type Props = ComboboxChipProps;
}

/** A button to remove a chip. Renders a `<button>` element. */
export const ChipRemove = ComboboxChipRemove;
export declare namespace ChipRemove {
	export type State = ComboboxChipRemoveState;
	export type Props = ComboboxChipRemoveProps;
}

/** Displays a single row of items in a grid list. Renders a `<div>` element. */
export const Row = ComboboxRow;
export declare namespace Row {
	export type State = ComboboxRowState;
	export type Props = ComboboxRowProps;
}

/** Renders filtered list items. Doesn't render its own HTML element. */
export const Collection: ComboboxCollectionComponent = ComboboxCollection;
export declare namespace Collection {
	export type State = ComboboxCollectionState;
	export type Props<Item = unknown> = ComboboxCollectionProps<Item>;
}

/** Renders its children only when the list is empty. Renders a `<div>` element. */
export const Empty = ComboboxEmpty;
export declare namespace Empty {
	export type State = ComboboxEmptyState;
	export type Props = ComboboxEmptyProps;
}

/** Clears the value when clicked. Renders a `<button>` element. */
export const Clear = ComboboxClear;
export declare namespace Clear {
	export type State = ComboboxClearState;
	export type Props = ComboboxClearProps;
}

/** A visual separator between items or groups. Renders a `<div>` element. */
export const Separator = ComboboxSeparator;
export declare namespace Separator {
	export type State = ComboboxSeparatorState;
	export type Props = ComboboxSeparatorProps;
}

/**
 * Creates a collection for the root's `items` prop: each item's selection value and label come
 * from `getValue` and `getLabel`.
 */
export { createComboboxItems as createItems } from "@sohedra/primitives-core/combobox";
/**
 * Returns text filters for the combobox's `filter`: by default they ignore case, accents and
 * punctuation, and a single selection's label matches every item.
 */
export { useComboboxFilter as useFilter } from "./combobox-filter.js";
/** Returns the filtered items of the enclosing root, as `current`. */
export { useComboboxFilteredItems as useFilteredItems } from "./combobox-filtered-items.js";
