// Select's styling hooks on Lynx: the classes and CSS variables its parts render, and how state maps to
// the classes. A name that takes a value is the start of its class: `ui-side` is `ui-side-bottom`.
import type {
	SelectIconState,
	SelectTriggerState,
	SelectValueState,
} from "@sohedra/primitives-core/select";

import { fieldValidityMapping } from "../../foundation/form/index.js";
import type { StateAttributesMapping } from "../../foundation/kernel/index.js";
import { PopupClasses, PopupTriggerClasses } from "../../foundation/popup/index.js";
import { PositionerCssVariables } from "../../foundation/position/index.js";
import { TransitionStatusClasses } from "../../foundation/presence/index.js";

/** The classes Select.Arrow renders. */
export const SelectArrowClasses = {
	/** Present when the select popup is open. */
	open: PopupClasses.open,
	/** Present when the select popup is closed. */
	closed: PopupClasses.closed,
	/** Which side the popup is positioned relative to the trigger. */
	side: PopupClasses.side,
	/** How the popup is aligned relative to the specified side. */
	align: PopupClasses.align,
	/** Present when the select arrow is uncentered. */
	uncentered: PopupClasses.uncentered,
} as const;

/** The classes Select.Backdrop renders. */
export const SelectBackdropClasses = {
	/** Present when the select is open. */
	open: PopupClasses.open,
	/** Present when the select is closed. */
	closed: PopupClasses.closed,
	/** Present when the select begins animating in. */
	startingStyle: TransitionStatusClasses.startingStyle,
	/** Present when the select is animating out. */
	endingStyle: TransitionStatusClasses.endingStyle,
} as const;

/** The classes Select.Icon renders. */
export const SelectIconClasses = {
	/** Present when the corresponding popup is open. */
	popupOpen: PopupTriggerClasses.popupOpen,
} as const;

/** The classes Select.Item renders. */
export const SelectItemClasses = {
	/** Present when the select item is selected. */
	selected: "ui-selected",
	/** Present when the select item is highlighted. */
	highlighted: "ui-highlighted",
	/** Present when the select item is disabled. */
	disabled: "ui-disabled",
} as const;

/** The classes Select.ItemIndicator renders. */
export const SelectItemIndicatorClasses = {
	/** Present when the indicator begins animating in. */
	startingStyle: TransitionStatusClasses.startingStyle,
	/** Present when the indicator is animating out. */
	endingStyle: TransitionStatusClasses.endingStyle,
} as const;

/** The classes Select.Popup renders. */
export const SelectPopupClasses = {
	/** Present when the select is open. */
	open: PopupClasses.open,
	/** Present when the select is closed. */
	closed: PopupClasses.closed,
	/** Present when the select begins animating in. */
	startingStyle: TransitionStatusClasses.startingStyle,
	/** Present when the select is animating out. */
	endingStyle: TransitionStatusClasses.endingStyle,
	/** Which side the popup is positioned relative to the trigger. */
	side: PopupClasses.side,
	/** How the popup is aligned relative to the specified side. */
	align: PopupClasses.align,
	/** Present if animations should be instant. */
	instant: PopupClasses.instant,
} as const;

/** The classes Select.Positioner renders. */
export const SelectPositionerClasses = {
	/** Present when the select popup is open. */
	open: PopupClasses.open,
	/** Present when the select popup is closed. */
	closed: PopupClasses.closed,
	/** Present when the anchor is hidden. */
	anchorHidden: PopupClasses.anchorHidden,
	/** Which side the popup is positioned relative to the trigger. */
	side: PopupClasses.side,
	/** How the popup is aligned relative to the specified side. */
	align: PopupClasses.align,
	/** Present if animations should be instant. */
	instant: PopupClasses.instant,
} as const;

/** The classes Select.Trigger renders. */
export const SelectTriggerClasses = {
	/** Present when the corresponding select is open. */
	popupOpen: PopupTriggerClasses.popupOpen,
	/** Present when the trigger is pressed. */
	pressed: PopupTriggerClasses.pressed,
	/** Present when the select is disabled. */
	disabled: "ui-disabled",
	/** Present when the select is readonly. */
	readonly: "ui-readonly",
	/** Which side the corresponding popup is positioned relative to its anchor. */
	popupSide: "ui-popup-side",
	/** Present when the select is required. */
	required: "ui-required",
	/** Present when the select is in a valid state (when wrapped in Field.Root). */
	valid: "ui-valid",
	/** Present when the select is in an invalid state (when wrapped in Field.Root). */
	invalid: "ui-invalid",
	/** Present when the select has been touched (when wrapped in Field.Root). */
	touched: "ui-touched",
	/** Present when the select's value has changed (when wrapped in Field.Root). */
	dirty: "ui-dirty",
	/** Present when the select has a value (when wrapped in Field.Root). */
	filled: "ui-filled",
	/** Present when the select trigger is focused (when wrapped in Field.Root). */
	focused: "ui-focused",
	/** Present when the select doesn't have a value. */
	placeholder: "ui-placeholder",
} as const;

/** The classes Select.Value renders. */
export const SelectValueClasses = {
	/** Present when the select doesn't have a value. */
	placeholder: "ui-placeholder",
} as const;

/** The CSS variables Select.Positioner sets. */
export const SelectPositionerCssVariables = {
	/** The available width between the trigger and the edge of the viewport. */
	availableWidth: PositionerCssVariables.availableWidth,
	/** The available height between the trigger and the edge of the viewport. */
	availableHeight: PositionerCssVariables.availableHeight,
	/** The anchor's width. */
	anchorWidth: PositionerCssVariables.anchorWidth,
	/** The anchor's height. */
	anchorHeight: PositionerCssVariables.anchorHeight,
} as const;

/** Select.Trigger's state → classes: `value` isn't rendered. */
export const selectTriggerStateMapping: StateAttributesMapping<SelectTriggerState> = {
	...fieldValidityMapping,
	open: (value) =>
		value ? `${SelectTriggerClasses.popupOpen} ${SelectTriggerClasses.pressed}` : null,
	popupSide: (value) => (value ? `${SelectTriggerClasses.popupSide}-${value}` : null),
	value: () => null,
};

/** Select.Value's state → classes: `value` isn't rendered. */
export const selectValueStateMapping: StateAttributesMapping<SelectValueState> = {
	value: () => null,
};

/** Select.Icon's state → classes. */
export const selectIconStateMapping: StateAttributesMapping<SelectIconState> = {
	open: (value) => (value ? SelectIconClasses.popupOpen : null),
};
