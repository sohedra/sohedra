// The part contract, on Field's parts.
import { describeConformance } from "../../conformance/conformance-part.js";

const state = {
	on: { disabled: true },
	isOn: ({ disabled }: { disabled: boolean }) => disabled,
	className: "ui-disabled",
};

describeConformance("Field.Root", {
	state,
});

describeConformance("Field.Item", {
	wrapper: "field",

	state,
});

describeConformance("Field.Label", {
	wrapper: "field",

	state,
});

describeConformance("Field.Description", {
	wrapper: "field",

	state,
});

describeConformance("Field.Control", {
	wrapper: "field",
	tag: "input",

	state,
});

describeConformance("Field.Error", {
	wrapper: "field",
	tag: "text",
	props: { match: true },
	state,
});
