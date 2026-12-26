// The part contract, on OTPField's parts.
import { OTPField } from "../../../src/index.js";
import { describeConformance } from "../../conformance/conformance-part.js";
import OtpFieldWrapper from "./fixtures/otp-field-wrapper.svelte";

const state = {
	on: { defaultValue: "1" },
	isOn: ({ filled }: { filled: boolean }) => filled,
};

describeConformance("OTPField.Root", { part: OTPField.Root, props: { length: 1 }, state });
describeConformance("OTPField.Input", { part: OTPField.Input, wrapper: OtpFieldWrapper, state });
