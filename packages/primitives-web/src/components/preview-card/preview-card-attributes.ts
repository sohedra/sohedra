// PreviewCard's styling hooks on the web: the data attributes and CSS variables its parts render,
// each read from the job that writes it. The state → attribute mappings are the popup and
// position jobs'.

import { PopupDataAttributes, PopupTriggerDataAttributes } from "../../foundation/popup/index.js";
import {
	PopupSizeCssVariables,
	PositionerCssVariables,
	ViewportDataAttributes,
} from "../../foundation/position/index.js";
import { TransitionStatusDataAttributes } from "../../foundation/presence/index.js";

/** The data attributes PreviewCard.Trigger renders. */
export const PreviewCardTriggerDataAttributes = {
	/** Present when the corresponding preview card is open. */
	popupOpen: PopupTriggerDataAttributes.popupOpen,
} as const;

/** The CSS variables PreviewCard.Positioner sets. */
export const PreviewCardPositionerCssVariables = {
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
	/** The width of the preview card's positioner. */
	positionerWidth: PositionerCssVariables.positionerWidth,
	/** The height of the preview card's positioner. */
	positionerHeight: PositionerCssVariables.positionerHeight,
} as const;

/** The data attributes PreviewCard.Positioner renders. */
export const PreviewCardPositionerDataAttributes = {
	/** Present when the preview card is open. */
	open: PopupDataAttributes.open,
	/** Present when the preview card is closed. */
	closed: PopupDataAttributes.closed,
	/** Present when the anchor is hidden. */
	anchorHidden: PopupDataAttributes.anchorHidden,
	/** Which side the popup is positioned relative to the trigger. */
	side: PopupDataAttributes.side,
	/** How the popup is aligned relative to the specified side. */
	align: PopupDataAttributes.align,
} as const;

/** The data attributes PreviewCard.Popup renders. */
export const PreviewCardPopupDataAttributes = {
	/** Present when the preview card is open. */
	open: PopupDataAttributes.open,
	/** Present when the preview card is closed. */
	closed: PopupDataAttributes.closed,
	/** Present when the preview card begins animating in. */
	startingStyle: TransitionStatusDataAttributes.startingStyle,
	/** Present when the preview card is animating out. */
	endingStyle: TransitionStatusDataAttributes.endingStyle,
	/** Which side the popup is positioned relative to the trigger. */
	side: PopupDataAttributes.side,
	/** How the popup is aligned relative to the specified side. */
	align: PopupDataAttributes.align,
} as const;

/** The data attributes PreviewCard.Arrow renders. */
export const PreviewCardArrowDataAttributes = {
	/** Present when the preview card is open. */
	open: PopupDataAttributes.open,
	/** Present when the preview card is closed. */
	closed: PopupDataAttributes.closed,
	/** Which side the popup is positioned relative to the trigger. */
	side: PopupDataAttributes.side,
	/** How the popup is aligned relative to the specified side. */
	align: PopupDataAttributes.align,
	/** Present when the preview card arrow is uncentered. */
	uncentered: PopupDataAttributes.uncentered,
} as const;

/** The data attributes PreviewCard.Backdrop renders. */
export const PreviewCardBackdropDataAttributes = {
	/** Present when the preview card is open. */
	open: PopupDataAttributes.open,
	/** Present when the preview card is closed. */
	closed: PopupDataAttributes.closed,
	/** Present when the preview card begins animating in. */
	startingStyle: TransitionStatusDataAttributes.startingStyle,
	/** Present when the preview card is animating out. */
	endingStyle: TransitionStatusDataAttributes.endingStyle,
} as const;

/** The CSS variables PreviewCard.Viewport sets. */
export const PreviewCardViewportCssVariables = {
	/** The width of the parent popup. */
	popupWidth: PopupSizeCssVariables.popupWidth,
	/** The height of the parent popup. */
	popupHeight: PopupSizeCssVariables.popupHeight,
} as const;

/** The data attributes PreviewCard.Viewport renders. */
export const PreviewCardViewportDataAttributes = {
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
