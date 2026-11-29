// Dialog's styling hooks on the web: the data attributes and CSS variables its parts render, each
// read from the job that writes it, and how state maps to the attributes.

import type { StateAttributesMapping } from "../../foundation/kernel/index.js";
import {
	PopupDataAttributes,
	PopupTriggerDataAttributes,
	popupTransitionStateMapping,
} from "../../foundation/popup/index.js";
import { TransitionStatusDataAttributes } from "../../foundation/presence/index.js";
import type { DialogPopupState } from "./dialog-types.js";

/** The data attributes Dialog.Trigger renders. */
export const DialogTriggerDataAttributes = {
	/** Present when the trigger is disabled. */
	disabled: PopupTriggerDataAttributes.disabled,
	/** Present when the corresponding dialog is open. */
	popupOpen: PopupTriggerDataAttributes.popupOpen,
} as const;

/** The data attributes Dialog.Popup renders. */
export const DialogPopupDataAttributes = {
	/** Present when the dialog is open. */
	open: PopupDataAttributes.open,
	/** Present when the dialog is closed. */
	closed: PopupDataAttributes.closed,
	/** Present when the dialog begins animating in. */
	startingStyle: TransitionStatusDataAttributes.startingStyle,
	/** Present when the dialog is animating out. */
	endingStyle: TransitionStatusDataAttributes.endingStyle,
	/** Present when the dialog is nested within another dialog. */
	nested: "data-nested",
	/** Present when the dialog has other open dialogs nested within it. */
	nestedDialogOpen: "data-nested-dialog-open",
} as const;

/** The CSS variables Dialog.Popup sets. */
export const DialogPopupCssVariables = {
	/** Indicates how many dialogs are nested within. */
	nestedDialogs: "--nested-dialogs",
} as const;

/** The data attributes Dialog.Backdrop renders. */
export const DialogBackdropDataAttributes = {
	/** Present when the dialog is open. */
	open: PopupDataAttributes.open,
	/** Present when the dialog is closed. */
	closed: PopupDataAttributes.closed,
	/** Present when the dialog begins animating in. */
	startingStyle: TransitionStatusDataAttributes.startingStyle,
	/** Present when the dialog is animating out. */
	endingStyle: TransitionStatusDataAttributes.endingStyle,
} as const;

/** The data attributes Dialog.Viewport renders. */
export const DialogViewportDataAttributes = {
	/** Present when the dialog is open. */
	open: PopupDataAttributes.open,
	/** Present when the dialog is closed. */
	closed: PopupDataAttributes.closed,
	/** Present when the dialog begins animating in. */
	startingStyle: TransitionStatusDataAttributes.startingStyle,
	/** Present when the dialog is animating out. */
	endingStyle: TransitionStatusDataAttributes.endingStyle,
	/** Present when the dialog is nested within another dialog. */
	nested: DialogPopupDataAttributes.nested,
	/** Present when the dialog has other open dialogs nested within it. */
	nestedDialogOpen: DialogPopupDataAttributes.nestedDialogOpen,
} as const;

/** The data attributes Dialog.Close renders. */
export const DialogCloseDataAttributes = {
	/** Present when the button is disabled. */
	disabled: "data-disabled",
} as const;

const NESTED_DIALOG_OPEN = { [DialogPopupDataAttributes.nestedDialogOpen]: "" };

/**
 * Popup and Viewport state → `data-open` / `data-closed`, the transition status, and
 * `data-nested-dialog-open`. `nested` isn't mapped: `true` renders as `data-nested` by default.
 */
export const dialogPopupStateMapping: StateAttributesMapping<DialogPopupState> = {
	open: popupTransitionStateMapping.open,
	transitionStatus: popupTransitionStateMapping.transitionStatus,
	nestedDialogOpen: (value) => (value ? NESTED_DIALOG_OPEN : null),
};
