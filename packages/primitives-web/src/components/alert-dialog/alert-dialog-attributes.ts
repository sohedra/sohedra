// AlertDialog's styling hooks on the web: Dialog's, under AlertDialog's names.
import {
	DialogBackdropDataAttributes,
	DialogCloseDataAttributes,
	DialogPopupCssVariables,
	DialogPopupDataAttributes,
	DialogTriggerDataAttributes,
	DialogViewportDataAttributes,
} from "../dialog/dialog-attributes.js";

/** The data attributes AlertDialog.Backdrop renders. */
export const AlertDialogBackdropDataAttributes = DialogBackdropDataAttributes;
/** The data attributes AlertDialog.Close renders. */
export const AlertDialogCloseDataAttributes = DialogCloseDataAttributes;
/** The CSS variables AlertDialog.Popup sets. */
export const AlertDialogPopupCssVariables = DialogPopupCssVariables;
/** The data attributes AlertDialog.Popup renders. */
export const AlertDialogPopupDataAttributes = DialogPopupDataAttributes;
/** The data attributes AlertDialog.Trigger renders. */
export const AlertDialogTriggerDataAttributes = {
	/** Present when the trigger is disabled. */
	disabled: DialogTriggerDataAttributes.disabled,
	/** Present when the corresponding alert dialog is open. */
	popupOpen: DialogTriggerDataAttributes.popupOpen,
} as const;
/** The data attributes AlertDialog.Viewport renders. */
export const AlertDialogViewportDataAttributes = DialogViewportDataAttributes;
