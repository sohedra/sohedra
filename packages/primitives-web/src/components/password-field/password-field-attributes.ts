// PasswordField's styling hooks on the web: the data attributes its parts render, and how state
// maps to them.
import { fieldValidityMapping } from "../../foundation/form/index.js";
import type { StateAttributesMapping } from "../../foundation/kernel/index.js";
import { TransitionStatusDataAttributes } from "../../foundation/presence/index.js";
import type { PasswordFieldRootState } from "./password-field-types.js";

/** The data attributes PasswordField.Group renders. */
export const PasswordFieldGroupDataAttributes = {
	/** Present when the password is revealed as plain text. */
	revealed: "data-revealed",
	/** Present when the password field is disabled. */
	disabled: "data-disabled",
	/** Present when the password field is in a valid state (when wrapped in Field.Root). */
	valid: "data-valid",
	/** Present when the password field is in an invalid state (when wrapped in Field.Root). */
	invalid: "data-invalid",
	/** Present when the password field has been touched (when wrapped in Field.Root). */
	touched: "data-touched",
	/** Present when the password field's value has changed (when wrapped in Field.Root). */
	dirty: "data-dirty",
	/** Present when the password field is filled (when wrapped in Field.Root). */
	filled: "data-filled",
	/** Present when the password input is focused (when wrapped in Field.Root). */
	focused: "data-focused",
} as const;

/** The data attributes PasswordField.Input renders: the same as the group's. */
export const PasswordFieldInputDataAttributes = PasswordFieldGroupDataAttributes;

/** The data attributes PasswordField.Toggle renders. */
export const PasswordFieldToggleDataAttributes = {
	/** Present when the password is revealed as plain text. */
	revealed: "data-revealed",
	/** Present when the toggle is disabled. */
	disabled: "data-disabled",
} as const;

/** The data attributes PasswordField.ToggleIndicator renders. */
export const PasswordFieldToggleIndicatorDataAttributes = {
	...PasswordFieldToggleDataAttributes,
	/** Present when the indicator begins animating in. */
	startingStyle: TransitionStatusDataAttributes.startingStyle,
	/** Present when the indicator is animating out. */
	endingStyle: TransitionStatusDataAttributes.endingStyle,
} as const;

/** The Root's state → data attributes, for Group and Input: the field's validity. */
export const passwordFieldStateMapping: StateAttributesMapping<PasswordFieldRootState> =
	fieldValidityMapping;
