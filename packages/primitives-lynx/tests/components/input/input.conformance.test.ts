// The part contract, on Input.
import { describeConformance } from "../../conformance/conformance-part.js";

const state = {
	on: { disabled: true },
	isOn: ({ disabled }: { disabled: boolean }) => disabled,
	className: "ui-disabled",
};

describeConformance("Input", {
	tag: "input",

	state,
});
