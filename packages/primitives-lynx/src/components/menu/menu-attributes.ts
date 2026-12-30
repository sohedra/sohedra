// Menu's styling hooks on Lynx: the classes and CSS variables its parts render, each read from the job
// that writes it. A name that takes a value is the start of its class: `ui-side` is `ui-side-bottom`.
import type { TransitionStatus } from "@sohedra/primitives-core/foundation/presence";

import type { StateAttributesMapping } from "../../foundation/kernel/index.js";
import { PopupClasses, PopupTriggerClasses } from "../../foundation/popup/index.js";
import { PositionerCssVariables, ViewportClasses } from "../../foundation/position/index.js";
import {
	TransitionStatusClasses,
	transitionStatusMapping,
} from "../../foundation/presence/index.js";

/** The classes a menu item renders while it is highlighted or disabled. */
const ITEM = {
	/** Present when the item is highlighted. */
	highlighted: "ui-highlighted",
	/** Present when the item is disabled. */
	disabled: "ui-disabled",
} as const;

/** The classes Menu.Trigger renders. */
export const MenuTriggerClasses = {
	/** Present when the corresponding menu is open. */
	popupOpen: PopupTriggerClasses.popupOpen,
	/** Present when the trigger is pressed. */
	pressed: PopupTriggerClasses.pressed,
	/** Present when the trigger is disabled. */
	disabled: PopupTriggerClasses.disabled,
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
} as const;

/** The classes Menu.Positioner renders. */
export const MenuPositionerClasses = {
	/** Present when the menu is open. */
	open: PopupClasses.open,
	/** Present when the menu is closed. */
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

/** The classes Menu.Popup renders. */
export const MenuPopupClasses = {
	/** Present when the menu is open. */
	open: PopupClasses.open,
	/** Present when the menu is closed. */
	closed: PopupClasses.closed,
	/** Present when the menu begins animating in. */
	startingStyle: TransitionStatusClasses.startingStyle,
	/** Present when the menu is animating out. */
	endingStyle: TransitionStatusClasses.endingStyle,
	/** Which side the popup is positioned relative to the trigger. */
	side: PopupClasses.side,
	/** How the popup is aligned relative to the specified side. */
	align: PopupClasses.align,
	/** Present if animations should be instant. */
	instant: PopupClasses.instant,
} as const;

/** The classes Menu.Arrow renders. */
export const MenuArrowClasses = {
	/** Present when the menu is open. */
	open: PopupClasses.open,
	/** Present when the menu is closed. */
	closed: PopupClasses.closed,
	/** Which side the popup is positioned relative to the trigger. */
	side: PopupClasses.side,
	/** How the popup is aligned relative to the specified side. */
	align: PopupClasses.align,
	/** Present when the menu arrow is uncentered. */
	uncentered: PopupClasses.uncentered,
} as const;

/** The classes Menu.Backdrop renders. */
export const MenuBackdropClasses = {
	/** Present when the menu is open. */
	open: PopupClasses.open,
	/** Present when the menu is closed. */
	closed: PopupClasses.closed,
	/** Present when the menu begins animating in. */
	startingStyle: TransitionStatusClasses.startingStyle,
	/** Present when the menu is animating out. */
	endingStyle: TransitionStatusClasses.endingStyle,
} as const;

/** The classes Menu.Viewport renders. */
export const MenuViewportClasses = {
	/** Indicates the direction from which the popup was activated. */
	activationDirection: ViewportClasses.activationDirection,
	/** Indicates that the viewport is transitioning between contents. */
	transitioning: ViewportClasses.transitioning,
	/** Present if animations should be instant. */
	instant: PopupClasses.instant,
} as const;

/** The classes Menu.Item renders. */
export const MenuItemClasses = ITEM;

/** The classes a checkable item and its indicator render. */
const CHECKED = {
	/** Present when the item is checked. */
	checked: "ui-checked",
	/** Present when the item is not checked. */
	unchecked: "ui-unchecked",
} as const;

/** The classes Menu.CheckboxItem renders. */
export const MenuCheckboxItemClasses = { ...CHECKED, ...ITEM } as const;

/** The classes Menu.CheckboxItemIndicator renders. */
export const MenuCheckboxItemIndicatorClasses = {
	...CHECKED,
	...ITEM,
	/** Present when the indicator begins animating in. */
	startingStyle: TransitionStatusClasses.startingStyle,
	/** Present when the indicator is animating out. */
	endingStyle: TransitionStatusClasses.endingStyle,
} as const;

/** The classes Menu.RadioGroup renders. */
export const MenuRadioGroupClasses = {
	/** Present when the radio group is disabled. */
	disabled: ITEM.disabled,
} as const;

/** The classes Menu.RadioItem renders. */
export const MenuRadioItemClasses = { ...CHECKED, ...ITEM } as const;

/** The classes Menu.RadioItemIndicator renders. */
export const MenuRadioItemIndicatorClasses = MenuCheckboxItemIndicatorClasses;

/** The classes Menu.SubmenuTrigger renders. */
export const MenuSubmenuTriggerClasses = {
	/** Present when the corresponding submenu is open. */
	popupOpen: PopupTriggerClasses.popupOpen,
	...ITEM,
} as const;

/** A checkable item's `checked` → `ui-checked` or `ui-unchecked`. */
export const menuCheckedStateMapping = {
	checked: (value: boolean) => (value ? CHECKED.checked : CHECKED.unchecked),
} satisfies StateAttributesMapping<{ checked: boolean }>;

/** An indicator's mapping: {@link menuCheckedStateMapping} and its transition status. */
export const menuIndicatorStateMapping = {
	...menuCheckedStateMapping,
	...transitionStatusMapping,
} satisfies StateAttributesMapping<{ checked: boolean; transitionStatus: TransitionStatus }>;
