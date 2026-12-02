// OTPField's styling hooks on the web: the data attributes its parts render, and how state maps to
// them.
import { fieldValidityMapping } from "../../foundation/form/index.js";
import type { StateAttributesMapping } from "../../foundation/kernel/index.js";
import { SeparatorDataAttributes } from "../separator/index.js";
import type { OTPFieldInputState, OTPFieldRootState } from "./otp-field-types.js";

/** The data attributes OTPField.Root renders. */
export const OTPFieldRootDataAttributes = {
	/** Present when all slots are filled. */
	complete: "data-complete",
	/** Present when the OTP field is disabled. */
	disabled: "data-disabled",
	/** Present when the OTP field is readonly. */
	readonly: "data-readonly",
	/** Present when the OTP field is required. */
	required: "data-required",
	/** Present when the OTP field is in a valid state (when wrapped in Field.Root). */
	valid: "data-valid",
	/** Present when the OTP field is in an invalid state (when wrapped in Field.Root). */
	invalid: "data-invalid",
	/** Present when the OTP field has been touched (when wrapped in Field.Root). */
	touched: "data-touched",
	/** Present when the OTP field's value has changed (when wrapped in Field.Root). */
	dirty: "data-dirty",
	/** Present when the OTP field contains at least one character. */
	filled: "data-filled",
	/** Present when one of the OTP field inputs is focused. */
	focused: "data-focused",
} as const;

/** The data attributes OTPField.Input renders. */
export const OTPFieldInputDataAttributes = {
	/** Present when all slots are filled. */
	complete: "data-complete",
	/** Present when the input contains a character. */
	filled: "data-filled",
	/** Present when the OTP field is disabled. */
	disabled: "data-disabled",
	/** Present when the OTP field is readonly. */
	readonly: "data-readonly",
	/** Present when the OTP field is required. */
	required: "data-required",
	/** Present when the OTP field is in a valid state (when wrapped in Field.Root). */
	valid: "data-valid",
	/** Present when the OTP field is in an invalid state (when wrapped in Field.Root). */
	invalid: "data-invalid",
	/** Present when the OTP field has been touched (when wrapped in Field.Root). */
	touched: "data-touched",
	/** Present when the OTP field's value has changed (when wrapped in Field.Root). */
	dirty: "data-dirty",
	/** Present when any OTP field input is focused. */
	focused: "data-focused",
} as const;

/** The data attributes OTPField.Separator renders: Separator's. */
export const OTPFieldSeparatorDataAttributes = SeparatorDataAttributes;

/** OTPField.Root state → data attributes: the value and length aren't rendered. */
export const otpFieldRootStateMapping: StateAttributesMapping<OTPFieldRootState> = {
	value: () => null,
	length: () => null,
	...fieldValidityMapping,
};

/** OTPField.Input state → data attributes: the slot's character and index aren't rendered. */
export const otpFieldInputStateMapping: StateAttributesMapping<OTPFieldInputState> = {
	value: () => null,
	index: () => null,
	...fieldValidityMapping,
};
