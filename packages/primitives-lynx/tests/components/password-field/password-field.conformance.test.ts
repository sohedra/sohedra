// The part contract, on PasswordField's parts.
import { describeConformance } from "../../conformance/conformance-part.js";

const wrapper = "password-field";
const on = { defaultRevealed: true };
const state = {
	on,
	isOn: ({ revealed }: { revealed: boolean }) => revealed,
	className: "ui-revealed",
};

describeConformance("PasswordField.Group", { wrapper, state });
describeConformance("PasswordField.Input", { tag: "input", wrapper, state });
describeConformance("PasswordField.Toggle", {
	readPress: (part) => part.attribute("class"),
	wrapper,
	state,
});
describeConformance("PasswordField.ToggleIndicator", { wrapper, state });
