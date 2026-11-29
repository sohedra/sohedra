// Dialog's own decisions, as pure functions: facts in, outcome out.

import type { PressType } from "../../foundation/dismiss/index.js";
import { POPUP_BEHAVIOR } from "../../foundation/popup/index.js";
import type { DialogVariant } from "./dialog-types.js";

/** The component name each variant warns with. */
export const DIALOG_NAMES: Readonly<Record<DialogVariant, string>> = {
	dialog: "Dialog",
	"alert-dialog": "AlertDialog",
	drawer: "Drawer",
};

/** A press outside the dialog's popup, as the platform saw it. */
export interface DialogOutsidePress {
	/** A press with the main button, or a tap with a single finger. */
	readonly primary: boolean;
	/** Whether the dialog renders a backdrop (its Backdrop part, or a modal's internal one). */
	readonly hasBackdrop: boolean;
	/**
	 * Whether the press landed on the dialog's own backdrop, or on an element around the popup
	 * that isn't a portal (a Viewport).
	 */
	readonly onOwnBackdrop: boolean;
}

/** What a dialog is in when an outside press comes. */
export interface DialogPressContext {
	/** Whether outside presses are turned off for now (a drawer's swipe-area gesture). */
	readonly suspended: boolean;
	/** Whether no dialog nested in this one is open. */
	readonly topmost: boolean;
	/** Whether pointer dismissal is disabled. */
	readonly disablePointerDismissal: boolean;
	/** The dialog's modality. */
	readonly modal: boolean | "trap-focus";
}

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
	const { mouse, touch } = POPUP_BEHAVIOR.dialog.outsidePress;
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

/**
 * Whether a close takes the active trigger as its `trigger`: one that carried none, while a
 * trigger owns the dialog, so a controlled close doesn't lose it too early.
 */
export function dialogCloseTakesActiveTrigger(
	next: boolean,
	hasTrigger: boolean,
	activeTriggerId: string | null,
): boolean {
	return !next && !hasTrigger && activeTriggerId != null;
}
