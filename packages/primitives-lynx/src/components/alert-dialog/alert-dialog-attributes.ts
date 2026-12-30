// AlertDialog's styling hooks on Lynx: Dialog's, under AlertDialog's names.
import {
	DialogBackdropClasses,
	DialogCloseClasses,
	DialogPopupCssVariables,
	DialogPopupClasses,
	DialogTriggerClasses,
	DialogViewportClasses,
} from "../dialog/dialog-attributes.js";

/** The classes AlertDialog.Backdrop renders. */
export const AlertDialogBackdropClasses = DialogBackdropClasses;
/** The classes AlertDialog.Close renders. */
export const AlertDialogCloseClasses = DialogCloseClasses;
/** The CSS variables AlertDialog.Popup sets. */
export const AlertDialogPopupCssVariables = DialogPopupCssVariables;
/** The classes AlertDialog.Popup renders. */
export const AlertDialogPopupClasses = DialogPopupClasses;
/** The classes AlertDialog.Trigger renders. */
export const AlertDialogTriggerClasses = {
	/** Present when the trigger is disabled. */
	disabled: DialogTriggerClasses.disabled,
	/** Present when the corresponding alert dialog is open. */
	popupOpen: DialogTriggerClasses.popupOpen,
} as const;
/** The classes AlertDialog.Viewport renders. */
export const AlertDialogViewportClasses = DialogViewportClasses;
