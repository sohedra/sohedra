// Tooltip's styling hooks on the web: the data attributes and CSS variables its parts render, each
// read from the job that writes it. The state → attribute mappings are the popup and position
// jobs'.

import { HoverTriggerDataAttributes } from "../../foundation/hover/index.js";
import { PopupDataAttributes, PopupTriggerDataAttributes } from "../../foundation/popup/index.js";
import {
	PopupSizeCssVariables,
	PositionerCssVariables,
	ViewportDataAttributes,
} from "../../foundation/position/index.js";
import { TransitionStatusDataAttributes } from "../../foundation/presence/index.js";

/** The data attributes Tooltip.Trigger renders. */
export const TooltipTriggerDataAttributes = {
	/** Present when the corresponding tooltip is open. */
	popupOpen: PopupTriggerDataAttributes.popupOpen,
	/**
	 * Present when the trigger is disabled, either by the `disabled` prop or by a parent
	 * `<Tooltip.Root>` component.
	 */
	triggerDisabled: HoverTriggerDataAttributes.triggerDisabled,
} as const;

/** The CSS variables Tooltip.Positioner sets. */
export const TooltipPositionerCssVariables = {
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
	/** The width of the tooltip's positioner. */
	positionerWidth: PositionerCssVariables.positionerWidth,
	/** The height of the tooltip's positioner. */
	positionerHeight: PositionerCssVariables.positionerHeight,
} as const;

/** The data attributes Tooltip.Positioner renders. */
export const TooltipPositionerDataAttributes = {
	/** Present when the tooltip is open. */
	open: PopupDataAttributes.open,
	/** Present when the tooltip is closed. */
	closed: PopupDataAttributes.closed,
	/** Present when the anchor is hidden. */
	anchorHidden: PopupDataAttributes.anchorHidden,
	/** Which side the popup is positioned relative to the trigger. */
	side: PopupDataAttributes.side,
	/** How the popup is aligned relative to the specified side. */
	align: PopupDataAttributes.align,
} as const;

/** The data attributes Tooltip.Popup renders. */
export const TooltipPopupDataAttributes = {
	/** Present when the tooltip is open. */
	open: PopupDataAttributes.open,
	/** Present when the tooltip is closed. */
	closed: PopupDataAttributes.closed,
	/** Present when the tooltip begins animating in. */
	startingStyle: TransitionStatusDataAttributes.startingStyle,
	/** Present when the tooltip is animating out. */
	endingStyle: TransitionStatusDataAttributes.endingStyle,
	/** Which side the popup is positioned relative to the trigger. */
	side: PopupDataAttributes.side,
	/** How the popup is aligned relative to the specified side. */
	align: PopupDataAttributes.align,
	/** Present if animations should be instant. */
	instant: PopupDataAttributes.instant,
} as const;

/** The data attributes Tooltip.Arrow renders. */
export const TooltipArrowDataAttributes = {
	/** Present when the tooltip is open. */
	open: PopupDataAttributes.open,
	/** Present when the tooltip is closed. */
	closed: PopupDataAttributes.closed,
	/** Which side the popup is positioned relative to the trigger. */
	side: PopupDataAttributes.side,
	/** How the popup is aligned relative to the specified side. */
	align: PopupDataAttributes.align,
	/** Present when the tooltip arrow is uncentered. */
	uncentered: PopupDataAttributes.uncentered,
	/** Present if animations should be instant. */
	instant: PopupDataAttributes.instant,
} as const;

/** The CSS variables Tooltip.Viewport sets. */
export const TooltipViewportCssVariables = {
	/** The width of the parent popup. */
	popupWidth: PopupSizeCssVariables.popupWidth,
	/** The height of the parent popup. */
	popupHeight: PopupSizeCssVariables.popupHeight,
} as const;

/** The data attributes Tooltip.Viewport renders. */
export const TooltipViewportDataAttributes = {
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
