// The part contract, on OTPField's parts.
import { describeConformance } from "../../conformance/conformance-part.js";

const state = {
	on: { defaultValue: "1" },
	isOn: ({ filled }: { filled: boolean }) => filled,
	className: "ui-filled",
};

describeConformance("OTPField.Root", { props: { length: 1 }, state });
// A user may replace what hides a slot from a screen reader, and `screen` leaves out what is hidden.
describeConformance("OTPField.Input", {
	wrapper: "otp-field",
	props: { "accessibility-elements-hidden": false },
	state,
});
