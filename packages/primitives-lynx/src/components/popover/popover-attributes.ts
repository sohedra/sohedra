// Popover's styling hooks on Lynx: the classes its parts render, each
// read from the job that writes it. The state → class mappings are the popup and position
// jobs'. A name that takes a value is the start of its class: `ui-side` is `ui-side-bottom`.

import { PopupClasses, PopupTriggerClasses } from "../../foundation/popup/index.js";
import { ViewportClasses } from "../../foundation/position/index.js";
import { TransitionStatusClasses } from "../../foundation/presence/index.js";

/** The classes Popover.Trigger renders. */
export const PopoverTriggerClasses = {
	/** Present when the corresponding popover is open. */
	popupOpen: PopupTriggerClasses.popupOpen,
	/** Present when the trigger is pressed. */
	pressed: PopupTriggerClasses.pressed,
	/** Present when the trigger is disabled. */
	disabled: PopupTriggerClasses.disabled,
} as const;

/** The classes Popover.Positioner renders. */
export const PopoverPositionerClasses = {
	/** Present when the popup is open. */
	open: PopupClasses.open,
	/** Present when the popup is closed. */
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

/** The classes Popover.Popup renders. */
export const PopoverPopupClasses = {
	/** Present when the popup is open. */
	open: PopupClasses.open,
	/** Present when the popup is closed. */
	closed: PopupClasses.closed,
	/** Present when the popup begins animating in. */
	startingStyle: TransitionStatusClasses.startingStyle,
	/** Present when the popup is animating out. */
	endingStyle: TransitionStatusClasses.endingStyle,
	/** Which side the popup is positioned relative to the trigger. */
	side: PopupClasses.side,
	/** How the popup is aligned relative to the specified side. */
	align: PopupClasses.align,
	/** Present if animations should be instant. */
	instant: PopupClasses.instant,
} as const;

/** The classes Popover.Arrow renders. */
export const PopoverArrowClasses = {
	/** Present when the popup is open. */
	open: PopupClasses.open,
	/** Present when the popup is closed. */
	closed: PopupClasses.closed,
	/** Which side the popup is positioned relative to the trigger. */
	side: PopupClasses.side,
	/** How the popup is aligned relative to the specified side. */
	align: PopupClasses.align,
	/** Present when the popover arrow is uncentered. */
	uncentered: PopupClasses.uncentered,
} as const;

/** The classes Popover.Backdrop renders. */
export const PopoverBackdropClasses = {
	/** Present when the popup is open. */
	open: PopupClasses.open,
	/** Present when the popup is closed. */
	closed: PopupClasses.closed,
	/** Present when the popup begins animating in. */
	startingStyle: TransitionStatusClasses.startingStyle,
	/** Present when the popup is animating out. */
	endingStyle: TransitionStatusClasses.endingStyle,
} as const;

/** The classes Popover.Viewport renders. */
export const PopoverViewportClasses = {
	/** Indicates the direction from which the popup was activated. */
	activationDirection: ViewportClasses.activationDirection,
	/** Indicates that the viewport is transitioning between contents. */
	transitioning: ViewportClasses.transitioning,
	/** Present if animations should be instant. */
	instant: PopupClasses.instant,
} as const;
