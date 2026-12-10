// NavigationMenu's styling hooks on the web: the data attributes and CSS variables its parts render,
// each read from the job that writes it, and the state → attribute mappings of its own parts.
import type {
	NavigationMenuContentState,
	NavigationMenuIconState,
} from "@sohedra/primitives-core/navigation-menu";

import type { StateAttributesMapping } from "../../foundation/kernel/index.js";
import {
	PopupDataAttributes,
	PopupTriggerDataAttributes,
	popupTransitionStateMapping,
	popupTriggerStateMapping,
} from "../../foundation/popup/index.js";
import {
	PopupSizeCssVariables,
	PositionerCssVariables,
	ViewportDataAttributes,
} from "../../foundation/position/index.js";
import { TransitionStatusDataAttributes } from "../../foundation/presence/index.js";

/** Marks a navigation menu's trigger: a press on one is never outside the menu. */
export const NAVIGATION_MENU_TRIGGER_ATTRIBUTE = "data-sohedra-navigation-menu-trigger";

/** The data attributes NavigationMenu.Content renders. */
export const NavigationMenuContentDataAttributes = {
	/** Present when the popup is open. */
	open: PopupDataAttributes.open,
	/** Present when the popup is closed. */
	closed: PopupDataAttributes.closed,
	/** Present when the content begins animating in. */
	startingStyle: TransitionStatusDataAttributes.startingStyle,
	/** Present when the content is animating out. */
	endingStyle: TransitionStatusDataAttributes.endingStyle,
	/** Which direction another trigger was activated from. */
	activationDirection: ViewportDataAttributes.activationDirection,
} as const;

/** The data attributes NavigationMenu.Trigger renders. */
export const NavigationMenuTriggerDataAttributes = {
	/** Present when the corresponding navigation menu is open. */
	popupOpen: PopupTriggerDataAttributes.popupOpen,
	/** Present when the trigger is pressed. */
	pressed: PopupTriggerDataAttributes.pressed,
	/** Present when the trigger is disabled. */
	disabled: PopupTriggerDataAttributes.disabled,
} as const;

/** The CSS variables NavigationMenu.Positioner sets. */
export const NavigationMenuPositionerCssVariables = {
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
	/** The fixed width of the positioner element. */
	positionerWidth: PositionerCssVariables.positionerWidth,
	/** The fixed height of the positioner element. */
	positionerHeight: PositionerCssVariables.positionerHeight,
} as const;

/** The data attributes NavigationMenu.Positioner renders. */
export const NavigationMenuPositionerDataAttributes = {
	/** Present when the popup is open. */
	open: PopupDataAttributes.open,
	/** Present when the popup is closed. */
	closed: PopupDataAttributes.closed,
	/** Present when the anchor is hidden. */
	anchorHidden: PopupDataAttributes.anchorHidden,
	/** Indicates which side the popup is positioned relative to the trigger. */
	side: PopupDataAttributes.side,
	/** Indicates how the popup is aligned relative to the specified side. */
	align: PopupDataAttributes.align,
	/** Present if animations should be instant. */
	instant: PopupDataAttributes.instant,
} as const;

/** The data attributes NavigationMenu.Backdrop renders. */
export const NavigationMenuBackdropDataAttributes = {
	/** Present when the popup is open. */
	open: PopupDataAttributes.open,
	/** Present when the popup is closed. */
	closed: PopupDataAttributes.closed,
	/** Present when the backdrop begins animating in. */
	startingStyle: TransitionStatusDataAttributes.startingStyle,
	/** Present when the backdrop is animating out. */
	endingStyle: TransitionStatusDataAttributes.endingStyle,
} as const;

/** The CSS variables NavigationMenu.Popup sets. */
export const NavigationMenuPopupCssVariables = {
	/** The fixed width of the popup element. */
	popupWidth: PopupSizeCssVariables.popupWidth,
	/** The fixed height of the popup element. */
	popupHeight: PopupSizeCssVariables.popupHeight,
} as const;

/** The data attributes NavigationMenu.Popup renders. */
export const NavigationMenuPopupDataAttributes = {
	/** Present when the popup is open. */
	open: PopupDataAttributes.open,
	/** Present when the popup is closed. */
	closed: PopupDataAttributes.closed,
	/** Present when the popup begins animating in. */
	startingStyle: TransitionStatusDataAttributes.startingStyle,
	/** Present when the popup is animating out. */
	endingStyle: TransitionStatusDataAttributes.endingStyle,
	/** Present when the anchor is hidden. */
	anchorHidden: PopupDataAttributes.anchorHidden,
	/** Indicates which side the popup is positioned relative to the trigger. */
	side: PopupDataAttributes.side,
	/** Indicates how the popup is aligned relative to the specified side. */
	align: PopupDataAttributes.align,
} as const;

/** The data attributes NavigationMenu.Arrow renders. */
export const NavigationMenuArrowDataAttributes = {
	/** Present when the popup is open. */
	open: PopupDataAttributes.open,
	/** Present when the popup is closed. */
	closed: PopupDataAttributes.closed,
	/** Indicates which side the popup is positioned relative to the trigger. */
	side: PopupDataAttributes.side,
	/** Indicates how the popup is aligned relative to the specified side. */
	align: PopupDataAttributes.align,
	/** Present when the popup arrow is uncentered. */
	uncentered: PopupDataAttributes.uncentered,
} as const;

/** The data attributes NavigationMenu.Link renders. */
export const NavigationMenuLinkDataAttributes = {
	/** Present when the link is the currently active page. */
	active: "data-active",
} as const;

/** The data attributes NavigationMenu.Icon renders. */
export const NavigationMenuIconDataAttributes = {
	/** Present when the navigation menu is open and the item is active. */
	popupOpen: PopupTriggerDataAttributes.popupOpen,
} as const;

/** NavigationMenu.Icon's attributes: `data-popup-open` while its item is open. */
export const iconStateMapping: StateAttributesMapping<NavigationMenuIconState> =
	popupTriggerStateMapping;

/** NavigationMenu.Content's attributes: open, transition and activation direction. */
export const contentStateMapping: StateAttributesMapping<NavigationMenuContentState> = {
	...popupTransitionStateMapping,
	activationDirection: (value) =>
		value ? { [NavigationMenuContentDataAttributes.activationDirection]: value } : null,
};
