// The part contract, on PasswordField's parts.
import { PasswordField } from "../../../src/index.js";
import { describeConformance } from "../../conformance/conformance-part.js";
import PasswordFieldWrapper from "./fixtures/password-field-wrapper.svelte";

const wrapper = PasswordFieldWrapper;
const on = { defaultRevealed: true };
const state = {
	on,
	isOn: ({ revealed }: { revealed: boolean }) => revealed,
};

describeConformance("PasswordField.Group", { part: PasswordField.Group, wrapper, state });
describeConformance("PasswordField.Input", {
	part: PasswordField.Input,
	isInput: true,
	wrapper,
	state,
});
describeConformance("PasswordField.Toggle", {
	part: PasswordField.Toggle,
	pressable: true,
	wrapper,
	state,
});
describeConformance("PasswordField.ToggleIndicator", {
	part: PasswordField.ToggleIndicator,
	wrapper,
	state,
});
