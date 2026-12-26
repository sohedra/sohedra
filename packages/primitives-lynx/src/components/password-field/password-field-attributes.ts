// PasswordField's styling hooks on Lynx: the classes its parts render, and how state
// maps to them.
import { fieldValidityMapping } from "../../foundation/form/index.js";
import type { StateAttributesMapping } from "../../foundation/kernel/index.js";
import { TransitionStatusClasses } from "../../foundation/presence/index.js";
import type { PasswordFieldRootState } from "./password-field-types.js";

/** The classes PasswordField.Group renders. */
export const PasswordFieldGroupClasses = {
	/** Present when the password is revealed as plain text. */
	revealed: "ui-revealed",
	/** Present when the password field is disabled. */
	disabled: "ui-disabled",
	/** Present when the password field is in a valid state (when wrapped in Field.Root). */
	valid: "ui-valid",
	/** Present when the password field is in an invalid state (when wrapped in Field.Root). */
	invalid: "ui-invalid",
	/** Present when the password field has been touched (when wrapped in Field.Root). */
	touched: "ui-touched",
	/** Present when the password field's value has changed (when wrapped in Field.Root). */
	dirty: "ui-dirty",
	/** Present when the password field is filled (when wrapped in Field.Root). */
	filled: "ui-filled",
	/** Present when the password input is focused (when wrapped in Field.Root). */
	focused: "ui-focused",
} as const;

/** The classes PasswordField.Input renders: the same as the group's. */
export const PasswordFieldInputClasses = PasswordFieldGroupClasses;

/** The classes PasswordField.Toggle renders. */
export const PasswordFieldToggleClasses = {
	/** Present when the password is revealed as plain text. */
	revealed: "ui-revealed",
	/** Present when the toggle is disabled. */
	disabled: "ui-disabled",
} as const;

/** The classes PasswordField.ToggleIndicator renders. */
export const PasswordFieldToggleIndicatorClasses = {
	...PasswordFieldToggleClasses,
	/** Present when the indicator begins animating in. */
	startingStyle: TransitionStatusClasses.startingStyle,
	/** Present when the indicator is animating out. */
	endingStyle: TransitionStatusClasses.endingStyle,
} as const;

/** The Root's state → classes, for Group and Input: the field's validity. */
export const passwordFieldStateMapping: StateAttributesMapping<PasswordFieldRootState> =
	fieldValidityMapping;
