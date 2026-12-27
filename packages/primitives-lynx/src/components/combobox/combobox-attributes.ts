// Combobox's styling hooks on Lynx: the classes and CSS variables its parts render, and how state maps
// to the classes. A name that takes a value is the start of its class: `ui-side` is `ui-side-bottom`.
import type { ComboboxClearState, ComboboxInputState } from "@sohedra/primitives-core/combobox";

import { fieldValidityMapping } from "../../foundation/form/index.js";
import type { StateAttributesMapping } from "../../foundation/kernel/index.js";
import { PopupClasses, PopupTriggerClasses } from "../../foundation/popup/index.js";
import { PositionerCssVariables } from "../../foundation/position/index.js";
import {
	TransitionStatusClasses,
	transitionStatusMapping,
} from "../../foundation/presence/index.js";

/** The classes Combobox.Input renders. */
export const ComboboxInputClasses = {
	/** Present when the corresponding popup is open. */
	popupOpen: PopupTriggerClasses.popupOpen,
	/** Present when the input is pressed. */
	pressed: PopupTriggerClasses.pressed,
	/** Present when the component is disabled. */
	disabled: "ui-disabled",
	/** Present when the component is readonly. */
	readonly: "ui-readonly",
	/** Indicates which side the corresponding popup is positioned relative to its anchor. */
	popupSide: "ui-popup-side",
	/** Present when the component is required. */
	required: "ui-required",
	/** Present when the component is in a valid state (when wrapped in Field.Root). */
	valid: "ui-valid",
	/** Present when the component is in an invalid state (when wrapped in Field.Root). */
	invalid: "ui-invalid",
	/** Present when the component has been touched (when wrapped in Field.Root). */
	touched: "ui-touched",
	/** Present when the component's value has changed (when wrapped in Field.Root). */
	dirty: "ui-dirty",
	/** Present when the component has a value (when wrapped in Field.Root). */
	filled: "ui-filled",
	/** Present when the input is focused (when wrapped in Field.Root). */
	focused: "ui-focused",
	/** Present when the corresponding items list is empty. */
	listEmpty: "ui-list-empty",
} as const;

/** The classes Combobox.InputGroup renders. */
export const ComboboxInputGroupClasses = {
	/** Present when the corresponding popup is open. */
	popupOpen: PopupTriggerClasses.popupOpen,
	/** Present when the input group is pressed. */
	pressed: PopupTriggerClasses.pressed,
	/** Present when the component is disabled. */
	disabled: "ui-disabled",
	/** Present when the component is readonly. */
	readonly: "ui-readonly",
	/** Indicates which side the corresponding popup is positioned relative to its anchor. */
	popupSide: "ui-popup-side",
	/** Present when the component is in a valid state (when wrapped in Field.Root). */
	valid: "ui-valid",
	/** Present when the component is in an invalid state (when wrapped in Field.Root). */
	invalid: "ui-invalid",
	/** Present when the component has been touched (when wrapped in Field.Root). */
	touched: "ui-touched",
	/** Present when the component's value has changed (when wrapped in Field.Root). */
	dirty: "ui-dirty",
	/** Present when the component has a value (when wrapped in Field.Root). */
	filled: "ui-filled",
	/** Present when the input is focused (when wrapped in Field.Root). */
	focused: "ui-focused",
	/** Present when the corresponding items list is empty. */
	listEmpty: "ui-list-empty",
	/** Present when the combobox doesn't have a value. */
	placeholder: "ui-placeholder",
} as const;

/** The classes Combobox.Trigger renders. */
export const ComboboxTriggerClasses = {
	/** Present when the corresponding popup is open. */
	popupOpen: PopupTriggerClasses.popupOpen,
	/** Present when the trigger is pressed. */
	pressed: PopupTriggerClasses.pressed,
	/** Present when the component is disabled. */
	disabled: "ui-disabled",
	/** Present when the component is readonly. */
	readonly: "ui-readonly",
	/** Indicates which side the corresponding popup is positioned relative to its anchor. */
	popupSide: "ui-popup-side",
	/** Present when the component is required. */
	required: "ui-required",
	/** Present when the component is in a valid state (when wrapped in Field.Root). */
	valid: "ui-valid",
	/** Present when the component is in an invalid state (when wrapped in Field.Root). */
	invalid: "ui-invalid",
	/** Present when the component has been touched (when wrapped in Field.Root). */
	touched: "ui-touched",
	/** Present when the component's value has changed (when wrapped in Field.Root). */
	dirty: "ui-dirty",
	/** Present when the component has a value (when wrapped in Field.Root). */
	filled: "ui-filled",
	/** Present when the trigger is focused (when wrapped in Field.Root). */
	focused: "ui-focused",
	/** Present when the corresponding items list is empty. */
	listEmpty: "ui-list-empty",
	/** Present when the combobox doesn't have a value. */
	placeholder: "ui-placeholder",
} as const;

/** The classes Combobox.Clear renders. */
export const ComboboxClearClasses = {
	/** Present when the corresponding popup is open. */
	popupOpen: PopupTriggerClasses.popupOpen,
	/** Present when the button is disabled. */
	disabled: "ui-disabled",
	/** Present when the button is visible. */
	visible: "ui-visible",
	/** Present when the button begins animating in. */
	startingStyle: TransitionStatusClasses.startingStyle,
	/** Present when the button is animating out. */
	endingStyle: TransitionStatusClasses.endingStyle,
} as const;

/** The classes Combobox.Positioner renders. */
export const ComboboxPositionerClasses = {
	/** Present when the popup is open. */
	open: PopupClasses.open,
	/** Present when the popup is closed. */
	closed: PopupClasses.closed,
	/** Present when the anchor is hidden. */
	anchorHidden: PopupClasses.anchorHidden,
	/** Indicates which side the popup is positioned relative to the anchor. */
	side: PopupClasses.side,
	/** Indicates how the popup is aligned relative to the specified side. */
	align: PopupClasses.align,
	/** Present when the items list is empty. */
	empty: "ui-empty",
	/** Present if animations should be instant. */
	instant: PopupClasses.instant,
} as const;

/** The classes Combobox.Popup renders. */
export const ComboboxPopupClasses = {
	/** Present when the popup is open. */
	open: PopupClasses.open,
	/** Present when the popup is closed. */
	closed: PopupClasses.closed,
	/** Present when the popup begins animating in. */
	startingStyle: TransitionStatusClasses.startingStyle,
	/** Present when the popup is animating out. */
	endingStyle: TransitionStatusClasses.endingStyle,
	/** Indicates which side the popup is positioned relative to the anchor. */
	side: PopupClasses.side,
	/** Indicates how the popup is aligned relative to the specified side. */
	align: PopupClasses.align,
	/** Present when the anchor is hidden. */
	anchorHidden: PopupClasses.anchorHidden,
	/** Present when the items list is empty. */
	empty: "ui-empty",
	/** Present if animations should be instant. */
	instant: PopupClasses.instant,
} as const;

/** The classes Combobox.Arrow renders. */
export const ComboboxArrowClasses = {
	/** Present when the popup is open. */
	open: PopupClasses.open,
	/** Present when the popup is closed. */
	closed: PopupClasses.closed,
	/** Indicates which side the popup is positioned relative to the anchor. */
	side: PopupClasses.side,
	/** Indicates how the popup is aligned relative to the specified side. */
	align: PopupClasses.align,
	/** Present when the arrow is uncentered. */
	uncentered: PopupClasses.uncentered,
} as const;

/** The classes Combobox.Backdrop renders. */
export const ComboboxBackdropClasses = {
	/** Present when the popup is open. */
	open: PopupClasses.open,
	/** Present when the popup is closed. */
	closed: PopupClasses.closed,
	/** Present when the popup begins animating in. */
	startingStyle: TransitionStatusClasses.startingStyle,
	/** Present when the popup is animating out. */
	endingStyle: TransitionStatusClasses.endingStyle,
} as const;

/** The classes Combobox.Item renders. */
export const ComboboxItemClasses = {
	/** Present when the item is selected. */
	selected: "ui-selected",
	/** Present when the item is highlighted. */
	highlighted: "ui-highlighted",
	/** Present when the item is disabled. */
	disabled: "ui-disabled",
} as const;

/** The classes Combobox.ItemIndicator renders. */
export const ComboboxItemIndicatorClasses = {
	/** Present when the indicator begins animating in. */
	startingStyle: TransitionStatusClasses.startingStyle,
	/** Present when the indicator is animating out. */
	endingStyle: TransitionStatusClasses.endingStyle,
} as const;

/** The CSS variables Combobox.Positioner sets. */
export const ComboboxPositionerCssVariables = {
	/** The available width between the anchor and the edge of the viewport. */
	availableWidth: PositionerCssVariables.availableWidth,
	/** The available height between the anchor and the edge of the viewport. */
	availableHeight: PositionerCssVariables.availableHeight,
	/** The anchor's width. */
	anchorWidth: PositionerCssVariables.anchorWidth,
	/** The anchor's height. */
	anchorHeight: PositionerCssVariables.anchorHeight,
} as const;

/** The input, the trigger and the input group: open, the popup's side, an empty list, and the field. */
export const comboboxControlStateMapping: StateAttributesMapping<ComboboxInputState> = {
	...fieldValidityMapping,
	open: (value) =>
		value ? `${ComboboxInputClasses.popupOpen} ${ComboboxInputClasses.pressed}` : null,
	popupSide: (side) => (side ? `${ComboboxInputClasses.popupSide}-${side}` : null),
	listEmpty: (empty) => (empty ? ComboboxInputClasses.listEmpty : null),
};

/** Combobox.Clear's state → classes. */
export const comboboxClearStateMapping: StateAttributesMapping<ComboboxClearState> = {
	...transitionStatusMapping,
	open: (value) => (value ? ComboboxClearClasses.popupOpen : null),
};
