// The part contract, on Input.
import { Input } from "../../../src/index.js";
import { describeConformance } from "../../conformance/conformance-part.js";

const state = {
	on: { disabled: true },
	isOn: ({ disabled }: { disabled: boolean }) => disabled,
};

describeConformance("Input", {
	part: Input,

	isInput: true,

	state,
});
