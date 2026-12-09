import type {
	OTPFieldInputState,
	OTPFieldRootChangeEventDetails as PlatformChangeEventDetails,
	OTPFieldRootChangeEventReason,
	OTPFieldRootCompleteEventDetails as PlatformCompleteEventDetails,
	OTPFieldRootCompleteEventReason,
	OTPFieldRootInvalidEventDetails as PlatformInvalidEventDetails,
	OTPFieldRootInvalidEventReason,
	OTPFieldRootState,
	OTPValidationType,
} from "@sohedra/primitives-core/otp-field";
import type { HTMLAttributes, HTMLInputAttributes } from "svelte/elements";

import type { SohedraComponentProps, WebTypes } from "../../foundation/kernel/index.js";

export type {
	OTPFieldInputState,
	OTPFieldRootChangeEventReason,
	OTPFieldRootCompleteEventReason,
	OTPFieldRootInvalidEventReason,
	OTPFieldRootState,
};

/** The type of input validation an OTP field applies. */
export type OTPFieldRootValidationType = OTPValidationType;

/** The details of a value change: why and how it happened, and `cancel()` to refuse it. */
export type OTPFieldRootChangeEventDetails = PlatformChangeEventDetails<WebTypes>;
/**
 * Details of rejected text. **Warning**: this is a generic event, not a change event: it can't be
 * canceled.
 */
export type OTPFieldRootInvalidEventDetails = PlatformInvalidEventDetails<WebTypes>;
/**
 * Details of a completion. **Warning**: this is a generic event, not a change event: it can't be
 * canceled.
 */
export type OTPFieldRootCompleteEventDetails = PlatformCompleteEventDetails<WebTypes>;

/** The props of OTPField.Root. */
export interface OTPFieldRootProps extends Omit<
	SohedraComponentProps<HTMLAttributes<HTMLDivElement>, OTPFieldRootState, HTMLDivElement>,
	"onchange"
> {
	/**
	 * The id of the first input element.
	 * Subsequent inputs derive their ids from it (`{id}-2`, `{id}-3`, and so on).
	 */
	id?: string | undefined;
	/**
	 * The input autocomplete attribute. Applied to the first slot and hidden validation input.
	 * @default 'one-time-code'
	 */
	autoComplete?: HTMLInputAttributes["autocomplete"] | undefined;
	/**
	 * A string specifying the `form` element with which the hidden input is associated.
	 * This string's value must match the id of a `form` element in the same document.
	 */
	form?: string | undefined;
	/**
	 * The number of OTP input slots.
	 * Required so the root can clamp values, detect completion, and generate
	 * consistent validation markup before all slots hydrate.
	 */
	length: number;
	/**
	 * Whether to submit the owning form when the OTP becomes complete.
	 * @default false
	 */
	autoSubmit?: boolean | undefined;
	/**
	 * Whether the slot inputs should mask entered characters.
	 * Pass `type` directly to individual `<OTPField.Input>` parts to use a custom
	 * input type.
	 * @default false
	 */
	mask?: boolean | undefined;
	/**
	 * The virtual keyboard hint applied to the slot inputs and hidden validation input.
	 *
	 * Built-in validation modes provide sensible defaults, but you can override them when needed.
	 */
	inputMode?: HTMLInputAttributes["inputmode"] | undefined;
	/**
	 * The type of input validation to apply to the OTP value.
	 * @default 'numeric'
	 */
	validationType?: OTPFieldRootValidationType | undefined;
	/**
	 * Function that normalizes the OTP value after whitespace is removed and before `validationType`
	 * filtering, so it can convert characters the filter would drop (other scripts' digits, a
	 * dotless i). It runs whenever OTP Field normalizes a value, including initial/default values,
	 * controlled values, and user edits.
	 *
	 * The returned value is filtered by `validationType`, then clamped to `length`.
	 * It should be idempotent because OTP Field may normalize the same value more than once while
	 * handling edits, storing state, and rendering controlled or uncontrolled values. Non-idempotent
	 * normalizers can compound across those normalization passes. Characters rejected while
	 * normalizing typed or pasted text are reported through `onValueInvalid`.
	 */
	normalizeValue?: ((value: string) => string) | undefined;
	/**
	 * Whether the user must enter a value before submitting a form.
	 * @default false
	 */
	required?: boolean | undefined;
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
	/**
	 * Whether the user should be unable to change the field value.
	 * @default false
	 */
	readOnly?: boolean | undefined;
	/** Identifies the field when a form is submitted. */
	name?: string | undefined;
	/** The OTP value (`bind:value`). */
	value?: string | undefined;
	/** The uncontrolled OTP value when the component is initially rendered. */
	defaultValue?: string | undefined;
	/**
	 * Callback fired when the OTP value changes.
	 *
	 * The `eventDetails.reason` indicates what triggered the change:
	 * - `'input-change'` for typing or autofill
	 * - `'input-clear'` when a character is removed by text input
	 * - `'input-paste'` for paste interactions
	 * - `'keyboard'` for keyboard interactions that change the value
	 */
	onValueChange?:
		| ((value: string, eventDetails: OTPFieldRootChangeEventDetails) => void)
		| undefined;
	/**
	 * Callback fired when entered text contains characters that are rejected by validation or
	 * normalization before the OTP value updates.
	 *
	 * The `value` argument is the attempted user-entered string before normalization.
	 */
	onValueInvalid?:
		| ((value: string, eventDetails: OTPFieldRootInvalidEventDetails) => void)
		| undefined;
	/**
	 * Callback function that is fired when the OTP value becomes complete, or when a complete value
	 * is pasted while the OTP is already complete.
	 *
	 * When the value changes, it runs later than `onValueChange`, after the internal value update is
	 * applied. If a complete pasted value matches the current value, `onValueChange` does not fire.
	 *
	 * If `autoSubmit` is enabled, it runs immediately before the owning form is submitted.
	 */
	onValueComplete?:
		| ((value: string, eventDetails: OTPFieldRootCompleteEventDetails) => void)
		| undefined;
}

/** The props of OTPField.Input. */
export interface OTPFieldInputProps extends SohedraComponentProps<
	HTMLInputAttributes,
	OTPFieldInputState,
	HTMLInputElement
> {}
