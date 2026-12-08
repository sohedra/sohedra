import SelectArrow from "./select-arrow.svelte";
import SelectBackdrop from "./select-backdrop.svelte";
import SelectGroupLabel from "./select-group-label.svelte";
import SelectGroup from "./select-group.svelte";
import SelectIcon from "./select-icon.svelte";
import SelectItemIndicator from "./select-item-indicator.svelte";
import SelectItemText from "./select-item-text.svelte";
import SelectItem from "./select-item.svelte";
import SelectLabel from "./select-label.svelte";
import SelectList from "./select-list.svelte";
import SelectPopup from "./select-popup.svelte";
import SelectPortal from "./select-portal.svelte";
import SelectPositioner from "./select-positioner.svelte";
import SelectRoot from "./select-root.svelte";
import SelectScrollDownArrow from "./select-scroll-down-arrow.svelte";
import SelectScrollUpArrow from "./select-scroll-up-arrow.svelte";
import SelectSeparator from "./select-separator.svelte";
import SelectTrigger from "./select-trigger.svelte";
import type {
	SelectArrowProps,
	SelectArrowState,
	SelectBackdropProps,
	SelectBackdropState,
	SelectGroupLabelProps,
	SelectGroupLabelState,
	SelectGroupProps,
	SelectGroupState,
	SelectIconProps,
	SelectIconState,
	SelectItemIndicatorProps,
	SelectItemIndicatorState,
	SelectItemProps,
	SelectItemState,
	SelectItemTextProps,
	SelectItemTextState,
	SelectLabelProps,
	SelectLabelState,
	SelectListProps,
	SelectListState,
	SelectPopupProps,
	SelectPopupState,
	SelectPortalProps,
	SelectPortalState,
	SelectPositionerProps,
	SelectPositionerState,
	SelectRootActions,
	SelectRootChangeEventDetails,
	SelectRootChangeEventReason,
	SelectRootComponent,
	SelectRootHighlightEventDetails,
	SelectRootHighlightEventReason,
	SelectRootOpenChangeEventDetails,
	SelectRootProps,
	SelectRootState,
	SelectScrollDownArrowProps,
	SelectScrollDownArrowState,
	SelectScrollUpArrowProps,
	SelectScrollUpArrowState,
	SelectSeparatorProps,
	SelectSeparatorState,
	SelectTriggerProps,
	SelectTriggerState,
	SelectValueProps,
	SelectValueState,
} from "./select-types.js";
import SelectValue from "./select-value.svelte";

/** Groups all parts of the select. Doesn't render its own HTML element, except the hidden inputs. */
export const Root: SelectRootComponent = SelectRoot;
export declare namespace Root {
	export type State = SelectRootState;
	export type Props<
		Value = unknown,
		Multiple extends boolean | undefined = false,
	> = SelectRootProps<Value, Multiple>;
	export type Actions = SelectRootActions;
	export type ChangeEventReason = SelectRootChangeEventReason;
	export type ChangeEventDetails = SelectRootChangeEventDetails;
	export type OpenChangeEventDetails = SelectRootOpenChangeEventDetails;
	export type HighlightEventReason = SelectRootHighlightEventReason;
	export type HighlightEventDetails = SelectRootHighlightEventDetails;
}

/** An accessible label that is automatically associated with the select trigger. Renders a `<div>` element. */
export const Label = SelectLabel;
export declare namespace Label {
	export type State = SelectLabelState;
	export type Props = SelectLabelProps;
}

/** A button that opens the select popup. Renders a `<button>` element. */
export const Trigger = SelectTrigger;
export declare namespace Trigger {
	export type State = SelectTriggerState;
	export type Props = SelectTriggerProps;
}

/** A text label of the currently selected item. Renders a `<span>` element. */
export const Value = SelectValue;
export declare namespace Value {
	export type State = SelectValueState;
	export type Props = SelectValueProps;
}

/** An icon that indicates that the trigger button opens a select popup. Renders a `<span>` element. */
export const Icon = SelectIcon;
export declare namespace Icon {
	export type State = SelectIconState;
	export type Props = SelectIconProps;
}

/** A portal element that moves the popup to a different part of the DOM. Renders a `<div>` element. */
export const Portal = SelectPortal;
export declare namespace Portal {
	export type State = SelectPortalState;
	export type Props = SelectPortalProps;
}

/** An overlay displayed beneath the select popup. Renders a `<div>` element. */
export const Backdrop = SelectBackdrop;
export declare namespace Backdrop {
	export type State = SelectBackdropState;
	export type Props = SelectBackdropProps;
}

/** Positions the select popup. Renders a `<div>` element. */
export const Positioner = SelectPositioner;
export declare namespace Positioner {
	export type State = SelectPositionerState;
	export type Props = SelectPositionerProps;
}

/** A container for the select list. Renders a `<div>` element. */
export const Popup = SelectPopup;
export declare namespace Popup {
	export type State = SelectPopupState;
	export type Props = SelectPopupProps;
}

/** A container for the select items. Renders a `<div>` element. */
export const List = SelectList;
export declare namespace List {
	export type State = SelectListState;
	export type Props = SelectListProps;
}

/** An individual option in the select popup. Renders a `<div>` element. */
export const Item = SelectItem;
export declare namespace Item {
	export type State = SelectItemState;
	export type Props = SelectItemProps;
}

/** Indicates whether the select item is selected. Renders a `<span>` element. */
export const ItemIndicator = SelectItemIndicator;
export declare namespace ItemIndicator {
	export type State = SelectItemIndicatorState;
	export type Props = SelectItemIndicatorProps;
}

/** A text label of the select item. Renders a `<div>` element. */
export const ItemText = SelectItemText;
export declare namespace ItemText {
	export type State = SelectItemTextState;
	export type Props = SelectItemTextProps;
}

/** Displays an element positioned against the select popup anchor. Renders a `<div>` element. */
export const Arrow = SelectArrow;
export declare namespace Arrow {
	export type State = SelectArrowState;
	export type Props = SelectArrowProps;
}

/** An element that scrolls the select popup down when hovered. Renders a `<div>` element. */
export const ScrollDownArrow = SelectScrollDownArrow;
export declare namespace ScrollDownArrow {
	export type State = SelectScrollDownArrowState;
	export type Props = SelectScrollDownArrowProps;
}

/** An element that scrolls the select popup up when hovered. Renders a `<div>` element. */
export const ScrollUpArrow = SelectScrollUpArrow;
export declare namespace ScrollUpArrow {
	export type State = SelectScrollUpArrowState;
	export type Props = SelectScrollUpArrowProps;
}

/** Groups related select items with the corresponding label. Renders a `<div>` element. */
export const Group = SelectGroup;
export declare namespace Group {
	export type State = SelectGroupState;
	export type Props = SelectGroupProps;
}

/** An accessible label that is automatically associated with its parent group. Renders a `<div>` element. */
export const GroupLabel = SelectGroupLabel;
export declare namespace GroupLabel {
	export type State = SelectGroupLabelState;
	export type Props = SelectGroupLabelProps;
}

/** A visual separator between items or groups. Renders a `<div>` element. */
export const Separator = SelectSeparator;
export declare namespace Separator {
	export type State = SelectSeparatorState;
	export type Props = SelectSeparatorProps;
}
