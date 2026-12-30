// OTPField's styling hooks on Lynx: the classes its parts render, and how state maps to
// them.
import { fieldValidityMapping } from "../../foundation/form/index.js";
import type { StateAttributesMapping } from "../../foundation/kernel/index.js";
import { SeparatorClasses } from "../separator/index.js";
import type { OTPFieldInputState, OTPFieldRootState } from "./otp-field-types.js";

/** The classes OTPField.Root renders. */
export const OTPFieldRootClasses = {
	/** Present when all slots are filled. */
	complete: "ui-complete",
	/** Present when the OTP field is disabled. */
	disabled: "ui-disabled",
	/** Present when the OTP field is readonly. */
	readonly: "ui-readonly",
	/** Present when the OTP field is required. */
	required: "ui-required",
	/** Present when the OTP field is in a valid state (when wrapped in Field.Root). */
	valid: "ui-valid",
	/** Present when the OTP field is in an invalid state (when wrapped in Field.Root). */
	invalid: "ui-invalid",
	/** Present when the OTP field has been touched (when wrapped in Field.Root). */
	touched: "ui-touched",
	/** Present when the OTP field's value has changed (when wrapped in Field.Root). */
	dirty: "ui-dirty",
	/** Present when the OTP field contains at least one character. */
	filled: "ui-filled",
	/** Present when one of the OTP field inputs is focused. */
	focused: "ui-focused",
} as const;

/** The classes OTPField.Input renders. */
export const OTPFieldInputClasses = {
	/** Present when all slots are filled. */
	complete: "ui-complete",
	/** Present when the slot takes the next character. */
	active: "ui-active",
	/** Present when the input contains a character. */
	filled: "ui-filled",
	/** Present when the OTP field is disabled. */
	disabled: "ui-disabled",
	/** Present when the OTP field is readonly. */
	readonly: "ui-readonly",
	/** Present when the OTP field is required. */
	required: "ui-required",
	/** Present when the OTP field is in a valid state (when wrapped in Field.Root). */
	valid: "ui-valid",
	/** Present when the OTP field is in an invalid state (when wrapped in Field.Root). */
	invalid: "ui-invalid",
	/** Present when the OTP field has been touched (when wrapped in Field.Root). */
	touched: "ui-touched",
	/** Present when the OTP field's value has changed (when wrapped in Field.Root). */
	dirty: "ui-dirty",
	/** Present when any OTP field input is focused. */
	focused: "ui-focused",
} as const;

/** The classes OTPField.Separator renders: Separator's. */
export const OTPFieldSeparatorClasses = SeparatorClasses;

/** OTPField.Root state → classes: the value and length aren't rendered. */
export const otpFieldRootStateMapping: StateAttributesMapping<OTPFieldRootState> = {
	value: () => null,
	length: () => null,
	...fieldValidityMapping,
};

/** OTPField.Input state → classes: the slot's character and index aren't rendered. */
export const otpFieldInputStateMapping: StateAttributesMapping<OTPFieldInputState> = {
	value: () => null,
	index: () => null,
	...fieldValidityMapping,
};
