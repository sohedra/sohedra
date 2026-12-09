// Combobox's styling hooks on the web: the data attributes and CSS variables its parts render, the
// popup's read from the jobs that write them, and how state maps to the attributes.
import type {
	ComboboxClearState,
	ComboboxInputState,
	ComboboxLabelState,
} from "@sohedra/primitives-core/combobox";

import { fieldValidityMapping } from "../../foundation/form/index.js";
import type { StateAttributesMapping } from "../../foundation/kernel/index.js";
import { PopupDataAttributes, PopupTriggerDataAttributes } from "../../foundation/popup/index.js";
import { PositionerCssVariables } from "../../foundation/position/index.js";
import {
	TransitionStatusDataAttributes,
	transitionStatusMapping,
} from "../../foundation/presence/index.js";

/** The data attributes Combobox.Input renders. */
export const ComboboxInputDataAttributes = {
	/** Present when the corresponding popup is open. */
	popupOpen: PopupTriggerDataAttributes.popupOpen,
	/** Present when the input is pressed. */
	pressed: PopupTriggerDataAttributes.pressed,
	/** Present when the component is disabled. */
	disabled: "data-disabled",
	/** Present when the component is readonly. */
	readonly: "data-readonly",
	/** Indicates which side the corresponding popup is positioned relative to its anchor. */
	popupSide: "data-popup-side",
	/** Present when the component is required. */
	required: "data-required",
	/** Present when the component is in a valid state (when wrapped in Field.Root). */
	valid: "data-valid",
	/** Present when the component is in an invalid state (when wrapped in Field.Root). */
	invalid: "data-invalid",
	/** Present when the component has been touched (when wrapped in Field.Root). */
	touched: "data-touched",
	/** Present when the component's value has changed (when wrapped in Field.Root). */
	dirty: "data-dirty",
	/** Present when the component has a value (when wrapped in Field.Root). */
	filled: "data-filled",
	/** Present when the input is focused (when wrapped in Field.Root). */
	focused: "data-focused",
	/** Present when the corresponding items list is empty. */
	listEmpty: "data-list-empty",
} as const;

/** The data attributes Combobox.InputGroup renders. */
export const ComboboxInputGroupDataAttributes = {
	/** Present when the corresponding popup is open. */
	popupOpen: PopupTriggerDataAttributes.popupOpen,
	/** Present when the input group is pressed. */
	pressed: PopupTriggerDataAttributes.pressed,
	/** Present when the component is disabled. */
	disabled: "data-disabled",
	/** Present when the component is readonly. */
	readonly: "data-readonly",
	/** Indicates which side the corresponding popup is positioned relative to its anchor. */
	popupSide: "data-popup-side",
	/** Present when the component is in a valid state (when wrapped in Field.Root). */
	valid: "data-valid",
	/** Present when the component is in an invalid state (when wrapped in Field.Root). */
	invalid: "data-invalid",
	/** Present when the component has been touched (when wrapped in Field.Root). */
	touched: "data-touched",
	/** Present when the component's value has changed (when wrapped in Field.Root). */
	dirty: "data-dirty",
	/** Present when the component has a value (when wrapped in Field.Root). */
	filled: "data-filled",
	/** Present when the input is focused (when wrapped in Field.Root). */
	focused: "data-focused",
	/** Present when the corresponding items list is empty. */
	listEmpty: "data-list-empty",
	/** Present when the combobox doesn't have a value. */
	placeholder: "data-placeholder",
} as const;

/** The data attributes Combobox.Trigger renders. */
export const ComboboxTriggerDataAttributes = {
	/** Present when the corresponding popup is open. */
	popupOpen: PopupTriggerDataAttributes.popupOpen,
	/** Present when the trigger is pressed. */
	pressed: PopupTriggerDataAttributes.pressed,
	/** Present when the component is disabled. */
	disabled: "data-disabled",
	/** Present when the component is readonly. */
	readonly: "data-readonly",
	/** Indicates which side the corresponding popup is positioned relative to its anchor. */
	popupSide: "data-popup-side",
	/** Present when the component is required. */
	required: "data-required",
	/** Present when the component is in a valid state (when wrapped in Field.Root). */
	valid: "data-valid",
	/** Present when the component is in an invalid state (when wrapped in Field.Root). */
	invalid: "data-invalid",
	/** Present when the component has been touched (when wrapped in Field.Root). */
	touched: "data-touched",
	/** Present when the component's value has changed (when wrapped in Field.Root). */
	dirty: "data-dirty",
	/** Present when the component has a value (when wrapped in Field.Root). */
	filled: "data-filled",
	/** Present when the trigger is focused (when wrapped in Field.Root). */
	focused: "data-focused",
	/** Present when the corresponding items list is empty. */
	listEmpty: "data-list-empty",
	/** Present when the combobox doesn't have a value. */
	placeholder: "data-placeholder",
} as const;

/** The data attributes Combobox.Backdrop renders. */
export const ComboboxBackdropDataAttributes = {
	/** Present when the popup is open. */
	open: PopupDataAttributes.open,
	/** Present when the popup is closed. */
	closed: PopupDataAttributes.closed,
	/** Present when the popup begins animating in. */
	startingStyle: TransitionStatusDataAttributes.startingStyle,
	/** Present when the popup is animating out. */
	endingStyle: TransitionStatusDataAttributes.endingStyle,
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
	/** The coordinates that this element is anchored to. Used for animations and transitions. */
	transformOrigin: PositionerCssVariables.transformOrigin,
} as const;

/** The data attributes Combobox.Positioner renders. */
export const ComboboxPositionerDataAttributes = {
	/** Present when the popup is open. */
	open: PopupDataAttributes.open,
	/** Present when the popup is closed. */
	closed: PopupDataAttributes.closed,
	/** Present when the anchor is hidden. */
	anchorHidden: PopupDataAttributes.anchorHidden,
	/** Indicates which side the popup is positioned relative to the anchor. */
	side: PopupDataAttributes.side,
	/** Indicates how the popup is aligned relative to the specified side. */
	align: PopupDataAttributes.align,
	/** Present when the items list is empty. */
	empty: "data-empty",
	/** Present if animations should be instant. */
	instant: PopupDataAttributes.instant,
} as const;

/** The data attributes Combobox.Popup renders. */
export const ComboboxPopupDataAttributes = {
	/** Present when the popup is open. */
	open: PopupDataAttributes.open,
	/** Present when the popup is closed. */
	closed: PopupDataAttributes.closed,
	/** Present when the popup begins animating in. */
	startingStyle: TransitionStatusDataAttributes.startingStyle,
	/** Present when the popup is animating out. */
	endingStyle: TransitionStatusDataAttributes.endingStyle,
	/** Indicates which side the popup is positioned relative to the anchor. */
	side: PopupDataAttributes.side,
	/** Indicates how the popup is aligned relative to the specified side. */
	align: PopupDataAttributes.align,
	/** Present when the anchor is hidden. */
	anchorHidden: PopupDataAttributes.anchorHidden,
	/** Present when the items list is empty. */
	empty: "data-empty",
	/** Present if animations should be instant. */
	instant: PopupDataAttributes.instant,
} as const;

/** The data attributes Combobox.Arrow renders. */
export const ComboboxArrowDataAttributes = {
	/** Present when the popup is open. */
	open: PopupDataAttributes.open,
	/** Present when the popup is closed. */
	closed: PopupDataAttributes.closed,
	/** Indicates which side the popup is positioned relative to the anchor. */
	side: PopupDataAttributes.side,
	/** Indicates how the popup is aligned relative to the specified side. */
	align: PopupDataAttributes.align,
	/** Present when the arrow is uncentered. */
	uncentered: PopupDataAttributes.uncentered,
} as const;

/** The data attributes Combobox.Item renders. */
export const ComboboxItemDataAttributes = {
	/** Present when the item is selected. */
	selected: "data-selected",
	/** Present when the item is highlighted. */
	highlighted: "data-highlighted",
	/** Present when the item is disabled. */
	disabled: "data-disabled",
} as const;

/** The data attributes Combobox.ItemIndicator renders. */
export const ComboboxItemIndicatorDataAttributes = {
	/** Present when the indicator begins animating in. */
	startingStyle: TransitionStatusDataAttributes.startingStyle,
	/** Present when the indicator is animating out. */
	endingStyle: TransitionStatusDataAttributes.endingStyle,
} as const;

/** The data attributes Combobox.Clear renders. */
export const ComboboxClearDataAttributes = {
	/** Present when the corresponding popup is open. */
	popupOpen: PopupTriggerDataAttributes.popupOpen,
	/** Present when the button is disabled. */
	disabled: "data-disabled",
	/** Present when the button is visible. */
	visible: "data-visible",
	/** Present when the button begins animating in. */
	startingStyle: TransitionStatusDataAttributes.startingStyle,
	/** Present when the button is animating out. */
	endingStyle: TransitionStatusDataAttributes.endingStyle,
} as const;

/** The data attributes Combobox.Separator renders. */
export const ComboboxSeparatorDataAttributes = {
	/** The orientation of the separator. */
	orientation: "data-orientation",
} as const;

const PRESSED_OPEN = {
	[PopupTriggerDataAttributes.popupOpen]: "",
	[PopupTriggerDataAttributes.pressed]: "",
};
const POPUP_OPEN = { [PopupTriggerDataAttributes.popupOpen]: "" };
const LIST_EMPTY = { [ComboboxInputDataAttributes.listEmpty]: "" };

/**
 * The input, the trigger and the input group: `data-popup-open` and `data-pressed` while open,
 * the popup's side, an empty list, and the field's validity.
 */
export const comboboxControlStateMapping: StateAttributesMapping<ComboboxInputState> = {
	...fieldValidityMapping,
	open: (value) => (value ? PRESSED_OPEN : null),
	popupSide: (side) => (side ? { [ComboboxInputDataAttributes.popupSide]: side } : null),
	listEmpty: (empty) => (empty ? LIST_EMPTY : null),
};

/** Clear state: `data-popup-open` while open, and the transition status. */
export const comboboxClearStateMapping: StateAttributesMapping<ComboboxClearState> = {
	...transitionStatusMapping,
	open: (value) => (value ? POPUP_OPEN : null),
};

/** Label state: its field's validity. */
export const comboboxLabelStateMapping: StateAttributesMapping<ComboboxLabelState> =
	fieldValidityMapping;
