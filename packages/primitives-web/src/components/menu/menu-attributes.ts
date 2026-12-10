// Menu's styling hooks on the web: the data attributes and CSS variables its parts render, each
// read from the job that writes it, and the mappings of the item states that have their own.
// ContextMenu renders the same parts under its own names.

import type { TransitionStatus } from "@sohedra/primitives-core/foundation/presence";

import type { StateAttributesMapping } from "../../foundation/kernel/index.js";
import { PopupDataAttributes, PopupTriggerDataAttributes } from "../../foundation/popup/index.js";
import {
	PopupSizeCssVariables,
	PositionerCssVariables,
	ViewportDataAttributes,
} from "../../foundation/position/index.js";
import {
	TransitionStatusDataAttributes,
	transitionStatusMapping,
} from "../../foundation/presence/index.js";

/** The data attributes a menu item renders while it is highlighted or disabled. */
const ITEM = {
	/** Present when the item is highlighted. */
	highlighted: "data-highlighted",
	/** Present when the item is disabled. */
	disabled: "data-disabled",
} as const;

/** The data attributes a checkable item and its indicator render. */
const CHECKED = {
	/** Present when the item is checked. */
	checked: "data-checked",
	/** Present when the item is not checked. */
	unchecked: "data-unchecked",
} as const;

/** The data attributes Menu.Trigger renders. */
export const MenuTriggerDataAttributes = {
	/** Present when the corresponding menu is open. */
	popupOpen: PopupTriggerDataAttributes.popupOpen,
	/** Present when the trigger is pressed. */
	pressed: PopupTriggerDataAttributes.pressed,
	/** Present when the trigger is disabled. */
	disabled: PopupTriggerDataAttributes.disabled,
} as const;

/** The CSS variables Menu.Positioner sets. */
export const MenuPositionerCssVariables = {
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
	/** The width of the menu's positioner. */
	positionerWidth: PositionerCssVariables.positionerWidth,
	/** The height of the menu's positioner. */
	positionerHeight: PositionerCssVariables.positionerHeight,
} as const;

/** The data attributes Menu.Positioner renders. */
export const MenuPositionerDataAttributes = {
	/** Present when the menu is open. */
	open: PopupDataAttributes.open,
	/** Present when the menu is closed. */
	closed: PopupDataAttributes.closed,
	/** Present when the anchor is hidden. */
	anchorHidden: PopupDataAttributes.anchorHidden,
	/** Which side the popup is positioned relative to the trigger. */
	side: PopupDataAttributes.side,
	/** How the popup is aligned relative to the specified side. */
	align: PopupDataAttributes.align,
	/** Present if animations should be instant. */
	instant: PopupDataAttributes.instant,
	/** Present when the menu is a submenu. */
	nested: "data-nested",
} as const;

/** The data attributes Menu.Popup renders. */
export const MenuPopupDataAttributes = {
	/** Present when the menu is open. */
	open: PopupDataAttributes.open,
	/** Present when the menu is closed. */
	closed: PopupDataAttributes.closed,
	/** Present when the menu begins animating in. */
	startingStyle: TransitionStatusDataAttributes.startingStyle,
	/** Present when the menu is animating out. */
	endingStyle: TransitionStatusDataAttributes.endingStyle,
	/** Which side the popup is positioned relative to the trigger. */
	side: PopupDataAttributes.side,
	/** How the popup is aligned relative to the specified side. */
	align: PopupDataAttributes.align,
	/** Present if animations should be instant. */
	instant: PopupDataAttributes.instant,
	/** Present when the menu is a submenu. */
	nested: "data-nested",
} as const;

/** The data attributes Menu.Arrow renders. */
export const MenuArrowDataAttributes = {
	/** Present when the menu is open. */
	open: PopupDataAttributes.open,
	/** Present when the menu is closed. */
	closed: PopupDataAttributes.closed,
	/** Which side the popup is positioned relative to the trigger. */
	side: PopupDataAttributes.side,
	/** How the popup is aligned relative to the specified side. */
	align: PopupDataAttributes.align,
	/** Present when the menu arrow is uncentered. */
	uncentered: PopupDataAttributes.uncentered,
} as const;

/** The data attributes Menu.Backdrop renders. */
export const MenuBackdropDataAttributes = {
	/** Present when the menu is open. */
	open: PopupDataAttributes.open,
	/** Present when the menu is closed. */
	closed: PopupDataAttributes.closed,
	/** Present when the menu begins animating in. */
	startingStyle: TransitionStatusDataAttributes.startingStyle,
	/** Present when the menu is animating out. */
	endingStyle: TransitionStatusDataAttributes.endingStyle,
} as const;

/** The CSS variables Menu.Viewport sets. */
export const MenuViewportCssVariables = {
	/** The width of the popup. */
	popupWidth: PopupSizeCssVariables.popupWidth,
	/** The height of the popup. */
	popupHeight: PopupSizeCssVariables.popupHeight,
} as const;

/** The data attributes Menu.Viewport renders. */
export const MenuViewportDataAttributes = {
	/** Applied to the direct child of the viewport when no transitions are present. */
	current: ViewportDataAttributes.current,
	/** Applied to the direct child of the viewport that contains the exiting content. */
	previous: ViewportDataAttributes.previous,
	/** Indicates the direction from which the popup was activated. */
	activationDirection: ViewportDataAttributes.activationDirection,
	/** Indicates that the viewport is transitioning between contents. */
	transitioning: ViewportDataAttributes.transitioning,
	/** Present if animations should be instant. */
	instant: PopupDataAttributes.instant,
} as const;

/** The data attributes Menu.Item renders. */
export const MenuItemDataAttributes = ITEM;

/** The data attributes Menu.LinkItem renders. */
export const MenuLinkItemDataAttributes = {
	/** Present when the link is highlighted. */
	highlighted: ITEM.highlighted,
} as const;

/** The data attributes Menu.CheckboxItem renders. */
export const MenuCheckboxItemDataAttributes = { ...CHECKED, ...ITEM } as const;

/** The data attributes Menu.CheckboxItemIndicator renders. */
export const MenuCheckboxItemIndicatorDataAttributes = {
	...CHECKED,
	...ITEM,
	/** Present when the indicator begins animating in. */
	startingStyle: TransitionStatusDataAttributes.startingStyle,
	/** Present when the indicator is animating out. */
	endingStyle: TransitionStatusDataAttributes.endingStyle,
} as const;

/** The data attributes Menu.RadioGroup renders. */
export const MenuRadioGroupDataAttributes = {
	/** Present when the radio group is disabled. */
	disabled: ITEM.disabled,
} as const;

/** The data attributes Menu.RadioItem renders. */
export const MenuRadioItemDataAttributes = { ...CHECKED, ...ITEM } as const;

/** The data attributes Menu.RadioItemIndicator renders. */
export const MenuRadioItemIndicatorDataAttributes = MenuCheckboxItemIndicatorDataAttributes;

/** The data attributes Menu.SubmenuTrigger renders. */
export const MenuSubmenuTriggerDataAttributes = {
	/** Present when the corresponding submenu is open. */
	popupOpen: PopupTriggerDataAttributes.popupOpen,
	...ITEM,
} as const;

/** The data attributes Menu.Separator renders. */
export const MenuSeparatorDataAttributes = {
	/** Indicates the orientation of the separator. */
	orientation: "data-orientation",
} as const;

/** The data attributes Menu.Input renders. */
export const MenuInputDataAttributes = {
	/** Present when the input shows its focus ring. */
	highlighted: ITEM.highlighted,
} as const;

/** The data attributes Menu.Clear renders. */
export const MenuClearDataAttributes = {
	/** Present when the button is disabled. */
	disabled: ITEM.disabled,
} as const;

const CHECKED_ATTRS = { [CHECKED.checked]: "" };
const UNCHECKED_ATTRS = { [CHECKED.unchecked]: "" };

/** A checkable item's `checked` → `data-checked` / `data-unchecked`. */
export const menuCheckedStateMapping = {
	checked(value: boolean): Record<string, string> {
		return value ? CHECKED_ATTRS : UNCHECKED_ATTRS;
	},
} satisfies StateAttributesMapping<{ checked: boolean }>;

/** An indicator's mapping: {@link menuCheckedStateMapping} and its transition status. */
export const menuIndicatorStateMapping = {
	...menuCheckedStateMapping,
	...transitionStatusMapping,
} satisfies StateAttributesMapping<{
	checked: boolean;
	transitionStatus: TransitionStatus;
}>;
