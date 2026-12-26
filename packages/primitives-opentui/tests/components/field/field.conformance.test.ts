// The part contract, on Field's parts.
import { Field } from "../../../src/index.js";
import { describeConformance } from "../../conformance/conformance-part.js";
import FieldWrapper from "./fixtures/field-wrapper.svelte";

const state = {
	on: { disabled: true },
	isOn: ({ disabled }: { disabled: boolean }) => disabled,
};

describeConformance("Field.Root", {
	part: Field.Root,

	state,
});

describeConformance("Field.Item", {
	part: Field.Item,
	wrapper: FieldWrapper,

	state,
});

describeConformance("Field.Label", {
	part: Field.Label,
	wrapper: FieldWrapper,

	state,
});

describeConformance("Field.Description", {
	part: Field.Description,
	wrapper: FieldWrapper,

	state,
});

describeConformance("Field.Control", {
	part: Field.Control,
	wrapper: FieldWrapper,
	isInput: true,

	state,
});

describeConformance("Field.Error", {
	part: Field.Error,
	wrapper: FieldWrapper,
	isText: true,
	props: { match: true },
	state,
});
