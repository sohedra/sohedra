import { REASONS } from "../../foundation/kernel/kernel-reasons.js";
import type { PasswordFieldRootChangeEventReason } from "./password-field-types.js";

/**
 * The visibility a change asks for: a submit hides the password, a reset restores the visibility
 * the field started with, and the toggle flips it.
 */
export function nextRevealed(
	reason: PasswordFieldRootChangeEventReason,
	current: boolean,
	initial: boolean,
): boolean {
	if (reason === REASONS.formSubmit) {
		return false;
	}
	if (reason === REASONS.formReset) {
		return initial;
	}
	return !current;
}
