import type { FieldRootState } from "../../foundation/form/index.js";
import type {
	ChangeEventDetails,
	GenericEventDetails,
	PlatformTypes,
	REASONS,
} from "../../foundation/kernel/index.js";

/** The state of OTPField.Root, which its `render` snippet, `class` and `style` receive. */
interface OtpFieldRootState extends FieldRootState {
	/** Whether all slots are filled. */
	complete: boolean;
	/** Whether the component should ignore user interaction. */
	disabled: boolean;
	/** The number of OTP input slots. */
	length: number;
	/** Whether the user should be unable to change the field value. */
	readOnly: boolean;
	/** Whether the user must enter a value before submitting a form. */
	required: boolean;
	/** The OTP value. */
	value: string;
}

/** The state of OTPField.Input: the root's, with the slot's own character and place. */
interface OtpFieldInputState extends Omit<OtpFieldRootState, "filled" | "value"> {
	/** Whether this input contains a character. */
	filled: boolean;
	/** The input index. */
	index: number;
	/** The character rendered in this slot. */
	value: string;
}

// Declared under the check's spelling of the component's name (`OtpField`), exported under its own.
export type { OtpFieldInputState as OTPFieldInputState, OtpFieldRootState as OTPFieldRootState };

/** Why the value changed. */
export type OTPFieldRootChangeEventReason =
	| typeof REASONS.inputChange
	| typeof REASONS.inputClear
	| typeof REASONS.inputPaste
	| typeof REASONS.keyboard;

/** The details of a value change: why and how it happened, and `cancel()` to refuse it. */
export type OTPFieldRootChangeEventDetails<T extends PlatformTypes> = ChangeEventDetails<
	OTPFieldRootChangeEventReason | T["reasons"],
	{},
	T
>;

/** Why entered text was rejected: it was typed or pasted. */
export type OTPFieldRootInvalidEventReason = typeof REASONS.inputChange | typeof REASONS.inputPaste;

/** The details of rejected text: a generic event, which can't be canceled. */
export type OTPFieldRootInvalidEventDetails<T extends PlatformTypes> = GenericEventDetails<
	OTPFieldRootInvalidEventReason | T["reasons"],
	{},
	T
>;

/** Why the value became complete: it was typed or pasted. */
export type OTPFieldRootCompleteEventReason =
	| typeof REASONS.inputChange
	| typeof REASONS.inputPaste;

/** The details of a completion: a generic event, which can't be canceled. */
export type OTPFieldRootCompleteEventDetails<T extends PlatformTypes> = GenericEventDetails<
	OTPFieldRootCompleteEventReason | T["reasons"],
	{},
	T
>;

/** The reasons a slot's text entry reports: typing (or autofill) and pasting. */
export type OTPFieldEntryReason = typeof REASONS.inputChange | typeof REASONS.inputPaste;
