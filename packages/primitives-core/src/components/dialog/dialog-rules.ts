// Dialog's own decisions, as pure functions: facts in, outcome out.

import type { PressType } from "../../foundation/dismiss/index.js";
import { DIALOG_BEHAVIOR } from "./dialog-behavior.js";
import type { DialogVariant, DialogOutsidePress, DialogPressContext } from "./dialog-types.js";

/** The component name each variant warns with. */
export const DIALOG_NAMES: Readonly<Record<DialogVariant, string>> = {
	dialog: "Dialog",
	"alert-dialog": "AlertDialog",
	drawer: "Drawer",
};

/** Whether a dialog is modal: an alert dialog always is; otherwise `modal`, `true` by default. */
export function dialogModal(
	variant: DialogVariant,
	modal: boolean | "trap-focus" | undefined,
): boolean | "trap-focus" {
	return variant === "alert-dialog" ? true : (modal ?? true);
}

/** Whether an outside press keeps the dialog open: always for an alert dialog. */
export function dialogPointerDismissalDisabled(
	variant: DialogVariant,
	disablePointerDismissal: boolean | undefined,
): boolean {
	return variant === "alert-dialog" || (disablePointerDismissal ?? false);
}

/**
 * Which press dismisses: with a backdrop, the click on it (`intentional`); otherwise the
 * behaviour row's answer, except that a dialog that only traps focus dismisses on the mouse press
 * itself, so outside content is no longer hidden from assistive technology while the press goes
 * on.
 */
export function dialogOutsidePress(
	hasBackdrop: boolean,
	modal: boolean | "trap-focus",
): PressType | { mouse: PressType; touch: PressType } {
	if (hasBackdrop) {
		return "intentional";
	}
	const { mouse, touch } = DIALOG_BEHAVIOR.outsidePress;
	return { mouse: modal === "trap-focus" ? "sloppy" : mouse, touch };
}

/**
 * Whether an outside press closes the dialog: a main-button press on the topmost dialog, unless
 * pointer dismissal is disabled or outside presses are suspended. A modal dialog with a backdrop
 * closes only on a press on its own backdrop, so a separate dialog's backdrop above it doesn't
 * close it.
 */
export function dismissesOnOutsidePress(
	press: DialogOutsidePress,
	dialog: DialogPressContext,
): boolean {
	if (dialog.suspended || !press.primary || !dialog.topmost || dialog.disablePointerDismissal) {
		return false;
	}
	if (dialog.modal !== false && press.hasBackdrop) {
		return press.onOwnBackdrop;
	}
	return true;
}
