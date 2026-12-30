import { Separator } from "../separator/index.js";
import OTPFieldInput from "./otp-field-input.svelte";
import OTPFieldRoot from "./otp-field-root.svelte";
import type {
	OTPFieldInputProps,
	OTPFieldInputState,
	OTPFieldRootChangeEventDetails,
	OTPFieldRootChangeEventReason,
	OTPFieldRootCompleteEventDetails,
	OTPFieldRootCompleteEventReason,
	OTPFieldRootInvalidEventDetails,
	OTPFieldRootInvalidEventReason,
	OTPFieldRootProps,
	OTPFieldRootState,
	OTPFieldRootValidationType,
} from "./otp-field-types.js";

/**
 * Groups all OTP field parts and manages their state. Renders a `<view>` element with an
 * `<input>` in it, which takes the text.
 */
export const Root = OTPFieldRoot;
export declare namespace Root {
	export type Props = OTPFieldRootProps;
	export type State = OTPFieldRootState;
	export type ValidationType = OTPFieldRootValidationType;
	export type ChangeEventReason = OTPFieldRootChangeEventReason;
	export type ChangeEventDetails = OTPFieldRootChangeEventDetails;
	export type InvalidEventReason = OTPFieldRootInvalidEventReason;
	export type InvalidEventDetails = OTPFieldRootInvalidEventDetails;
	export type CompleteEventReason = OTPFieldRootCompleteEventReason;
	export type CompleteEventDetails = OTPFieldRootCompleteEventDetails;
}

/** Shows one character of the code. Renders a `<view>` element. */
export const Input = OTPFieldInput;
export declare namespace Input {
	export type Props = OTPFieldInputProps;
	export type State = OTPFieldInputState;
}

/** A separator between groups of slots: Separator. Renders a `<view>` element. */
export { Separator };
