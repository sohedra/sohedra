// Select's styling hooks on the web: the data attributes and CSS variables its parts render, the
// popup's read from the jobs that write them, and how state maps to the attributes.
import type {
	SelectIconState,
	SelectLabelState,
	SelectTriggerState,
	SelectValueState,
} from "@sohedra/primitives-core/select";

import type { StateAttributesMapping } from "../../foundation/kernel/index.js";
import { PopupDataAttributes, PopupTriggerDataAttributes } from "../../foundation/popup/index.js";
import { PositionerCssVariables } from "../../foundation/position/index.js";
import { TransitionStatusDataAttributes } from "../../foundation/presence/index.js";

/** The data attributes Select.Trigger renders. */
export const SelectTriggerDataAttributes = {
	/** Present when the corresponding select is open. */
	popupOpen: PopupTriggerDataAttributes.popupOpen,
	/** Present when the trigger is pressed. */
	pressed: PopupTriggerDataAttributes.pressed,
	/** Present when the select is disabled. */
	disabled: "data-disabled",
	/** Present when the select is readonly. */
	readonly: "data-readonly",
	/** Which side the corresponding popup is positioned relative to its anchor. */
	popupSide: "data-popup-side",
	/** Present when the select is required. */
	required: "data-required",
	/** Present when the select is in a valid state (when wrapped in Field.Root). */
	valid: "data-valid",
	/** Present when the select is in an invalid state (when wrapped in Field.Root). */
	invalid: "data-invalid",
	/** Present when the select has been touched (when wrapped in Field.Root). */
	touched: "data-touched",
	/** Present when the select's value has changed (when wrapped in Field.Root). */
	dirty: "data-dirty",
	/** Present when the select has a value (when wrapped in Field.Root). */
	filled: "data-filled",
	/** Present when the select trigger is focused (when wrapped in Field.Root). */
	focused: "data-focused",
	/** Present when the select doesn't have a value. */
	placeholder: "data-placeholder",
} as const;

/** The data attributes Select.Value renders. */
export const SelectValueDataAttributes = {
	/** Present when the select doesn't have a value. */
	placeholder: "data-placeholder",
} as const;

/** The data attributes Select.Icon renders. */
export const SelectIconDataAttributes = {
	/** Present when the corresponding popup is open. */
	popupOpen: PopupTriggerDataAttributes.popupOpen,
} as const;

/** The data attributes Select.Backdrop renders. */
export const SelectBackdropDataAttributes = {
	/** Present when the select is open. */
	open: PopupDataAttributes.open,
	/** Present when the select is closed. */
	closed: PopupDataAttributes.closed,
	/** Present when the select begins animating in. */
	startingStyle: TransitionStatusDataAttributes.startingStyle,
	/** Present when the select is animating out. */
	endingStyle: TransitionStatusDataAttributes.endingStyle,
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
	/** The coordinates that this element is anchored to. Used for animations and transitions. */
	transformOrigin: PositionerCssVariables.transformOrigin,
} as const;

/** The data attributes Select.Positioner renders. */
export const SelectPositionerDataAttributes = {
	/** Present when the select popup is open. */
	open: PopupDataAttributes.open,
	/** Present when the select popup is closed. */
	closed: PopupDataAttributes.closed,
	/** Present when the anchor is hidden. */
	anchorHidden: PopupDataAttributes.anchorHidden,
	/** Which side the popup is positioned relative to the trigger (`none` when item-aligned). */
	side: PopupDataAttributes.side,
	/** How the popup is aligned relative to the specified side. */
	align: PopupDataAttributes.align,
	/** Present if animations should be instant. */
	instant: PopupDataAttributes.instant,
} as const;

/** The data attributes Select.Popup renders. */
export const SelectPopupDataAttributes = {
	/** Present when the select is open. */
	open: PopupDataAttributes.open,
	/** Present when the select is closed. */
	closed: PopupDataAttributes.closed,
	/** Present when the select begins animating in. */
	startingStyle: TransitionStatusDataAttributes.startingStyle,
	/** Present when the select is animating out. */
	endingStyle: TransitionStatusDataAttributes.endingStyle,
	/** Which side the popup is positioned relative to the trigger (`none` when item-aligned). */
	side: PopupDataAttributes.side,
	/** How the popup is aligned relative to the specified side. */
	align: PopupDataAttributes.align,
	/** Present if animations should be instant. */
	instant: PopupDataAttributes.instant,
} as const;

/** The data attributes Select.Item renders. */
export const SelectItemDataAttributes = {
	/** Present when the select item is selected. */
	selected: "data-selected",
	/** Present when the select item is highlighted. */
	highlighted: "data-highlighted",
	/** Present when the select item is disabled. */
	disabled: "data-disabled",
} as const;

/** The data attributes Select.ItemIndicator renders. */
export const SelectItemIndicatorDataAttributes = {
	/** Present when the indicator begins animating in. */
	startingStyle: TransitionStatusDataAttributes.startingStyle,
	/** Present when the indicator is animating out. */
	endingStyle: TransitionStatusDataAttributes.endingStyle,
} as const;

/** The data attributes Select.Arrow renders. */
export const SelectArrowDataAttributes = {
	/** Present when the select popup is open. */
	open: PopupDataAttributes.open,
	/** Present when the select popup is closed. */
	closed: PopupDataAttributes.closed,
	/** Which side the popup is positioned relative to the trigger. */
	side: PopupDataAttributes.side,
	/** How the popup is aligned relative to the specified side. */
	align: PopupDataAttributes.align,
	/** Present when the select arrow is uncentered. */
	uncentered: PopupDataAttributes.uncentered,
} as const;

/** The data attributes Select.ScrollDownArrow renders. */
export const SelectScrollDownArrowDataAttributes = {
	/** Present when the scroll arrow begins animating in. */
	startingStyle: TransitionStatusDataAttributes.startingStyle,
	/** Present when the scroll arrow is animating out. */
	endingStyle: TransitionStatusDataAttributes.endingStyle,
	/** The direction of the scroll arrow (`down`). */
	direction: "data-direction",
	/** Present when the scroll arrow is visible. */
	visible: "data-visible",
	/** Which side the popup is positioned relative to the trigger. */
	side: PopupDataAttributes.side,
} as const;

/** The data attributes Select.ScrollUpArrow renders. */
export const SelectScrollUpArrowDataAttributes = {
	/** Present when the scroll arrow begins animating in. */
	startingStyle: TransitionStatusDataAttributes.startingStyle,
	/** Present when the scroll arrow is animating out. */
	endingStyle: TransitionStatusDataAttributes.endingStyle,
	/** The direction of the scroll arrow (`up`). */
	direction: "data-direction",
	/** Present when the scroll arrow is visible. */
	visible: "data-visible",
	/** Which side the popup is positioned relative to the trigger. */
	side: PopupDataAttributes.side,
} as const;

/** The data attributes Select.Separator renders. */
export const SelectSeparatorDataAttributes = {
	/** The orientation of the separator. */
	orientation: "data-orientation",
} as const;

/** The data attributes Select.Input renders. */
export const SelectInputDataAttributes = {
	/** Present while the input shows its focus ring. Cleared when keyboard navigation highlights an item. */
	highlighted: "data-highlighted",
} as const;

/** The data attributes Select.Clear renders. */
export const SelectClearDataAttributes = {
	/** Present when the button is disabled. */
	disabled: "data-disabled",
} as const;

const PRESSED_OPEN = {
	[SelectTriggerDataAttributes.popupOpen]: "",
	[SelectTriggerDataAttributes.pressed]: "",
};
const ICON_OPEN = { [SelectIconDataAttributes.popupOpen]: "" };

const VALID = { [SelectTriggerDataAttributes.valid]: "" };
const INVALID = { [SelectTriggerDataAttributes.invalid]: "" };

// Field validity: absent until validated, then `data-valid` or `data-invalid`.
function validity(value: boolean | null): Record<string, string> | null {
	if (value === null) {
		return null;
	}
	return value ? VALID : INVALID;
}

/** Trigger state: `data-popup-open` and `data-pressed` while open, its field's validity. */
export const selectTriggerStateMapping: StateAttributesMapping<SelectTriggerState> = {
	open: (value) => (value ? PRESSED_OPEN : null),
	valid: validity,
	popupSide: (side) => (side ? { [SelectTriggerDataAttributes.popupSide]: side } : null),
	value: () => null,
};

/** Value state: the value itself renders no attribute. */
export const selectValueStateMapping: StateAttributesMapping<SelectValueState> = {
	value: () => null,
};

/** Icon state: `data-popup-open` while open. */
export const selectIconStateMapping: StateAttributesMapping<SelectIconState> = {
	open: (value) => (value ? ICON_OPEN : null),
};

/** Label state: its field's validity. */
export const selectLabelStateMapping: StateAttributesMapping<SelectLabelState> = {
	valid: validity,
};
