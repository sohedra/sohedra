// Dialog's styling hooks on Lynx: the classes and the CSS variable its parts render, and how state
// maps to them.

import type { StateAttributesMapping } from "../../foundation/kernel/index.js";
import {
	PopupClasses,
	PopupTriggerClasses,
	popupTransitionStateMapping,
} from "../../foundation/popup/index.js";
import { TransitionStatusClasses } from "../../foundation/presence/index.js";
import type { DialogPopupState } from "./dialog-types.js";

/** The classes Dialog.Trigger renders. */
export const DialogTriggerClasses = {
	/** Present when the trigger is disabled. */
	disabled: PopupTriggerClasses.disabled,
	/** Present when the corresponding dialog is open. */
	popupOpen: PopupTriggerClasses.popupOpen,
} as const;

/** The classes Dialog.Popup renders. */
export const DialogPopupClasses = {
	/** Present when the dialog is open. */
	open: PopupClasses.open,
	/** Present when the dialog is closed. */
	closed: PopupClasses.closed,
	/** Present when the dialog begins animating in. */
	startingStyle: TransitionStatusClasses.startingStyle,
	/** Present when the dialog is animating out. */
	endingStyle: TransitionStatusClasses.endingStyle,
	/** Present when the dialog is nested within another dialog. */
	nested: "ui-nested",
	/** Present when the dialog has other open dialogs nested within it. */
	nestedDialogOpen: "ui-nested-dialog-open",
} as const;

/** The CSS variables Dialog.Popup sets. */
export const DialogPopupCssVariables = {
	/** Indicates how many dialogs are nested within. */
	nestedDialogs: "--nested-dialogs",
} as const;

/** The classes Dialog.Backdrop renders. */
export const DialogBackdropClasses = {
	/** Present when the dialog is open. */
	open: PopupClasses.open,
	/** Present when the dialog is closed. */
	closed: PopupClasses.closed,
	/** Present when the dialog begins animating in. */
	startingStyle: TransitionStatusClasses.startingStyle,
	/** Present when the dialog is animating out. */
	endingStyle: TransitionStatusClasses.endingStyle,
} as const;

/** The classes Dialog.Viewport renders. */
export const DialogViewportClasses = {
	/** Present when the dialog is open. */
	open: PopupClasses.open,
	/** Present when the dialog is closed. */
	closed: PopupClasses.closed,
	/** Present when the dialog begins animating in. */
	startingStyle: TransitionStatusClasses.startingStyle,
	/** Present when the dialog is animating out. */
	endingStyle: TransitionStatusClasses.endingStyle,
	/** Present when the dialog is nested within another dialog. */
	nested: DialogPopupClasses.nested,
	/** Present when the dialog has other open dialogs nested within it. */
	nestedDialogOpen: DialogPopupClasses.nestedDialogOpen,
} as const;

/** The classes Dialog.Close renders. */
export const DialogCloseClasses = {
	/** Present when the button is disabled. */
	disabled: "ui-disabled",
} as const;

const NESTED_DIALOG_OPEN = DialogPopupClasses.nestedDialogOpen;

/** Popup and Viewport state → classes. `nested` isn't mapped: `true` gives `ui-nested` by default. */
export const dialogPopupStateMapping: StateAttributesMapping<DialogPopupState> = {
	open: popupTransitionStateMapping.open,
	transitionStatus: popupTransitionStateMapping.transitionStatus,
	nestedDialogOpen: (value) => (value ? NESTED_DIALOG_OPEN : null),
};
