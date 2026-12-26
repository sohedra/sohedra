// The part contract, on NumberField's parts.
import { NumberField } from "../../../src/index.js";
import { describeConformance } from "../../conformance/conformance-part.js";
import NumberFieldWrapper from "./fixtures/number-field-wrapper.svelte";

const state = {
	on: { readOnly: true },
	isOn: ({ readOnly }: { readOnly: boolean }) => readOnly,
};

describeConformance("NumberField.Root", { part: NumberField.Root, state });
describeConformance("NumberField.Group", {
	part: NumberField.Group,
	wrapper: NumberFieldWrapper,
	state,
});
describeConformance("NumberField.Increment", {
	part: NumberField.Increment,
	wrapper: NumberFieldWrapper,
	state,
});
describeConformance("NumberField.Decrement", {
	part: NumberField.Decrement,
	wrapper: NumberFieldWrapper,
	state,
});
describeConformance("NumberField.ScrubArea", {
	part: NumberField.ScrubArea,
	wrapper: NumberFieldWrapper,
	state,
});
describeConformance("NumberField.Input", {
	part: NumberField.Input,
	wrapper: NumberFieldWrapper,
	isInput: true,
	state,
});
