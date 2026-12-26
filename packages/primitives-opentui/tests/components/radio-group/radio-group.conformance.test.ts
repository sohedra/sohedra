// The part contract, on RadioGroup.
import { RadioGroup, type RadioGroupState } from "../../../src/index.js";
import { describeConformance } from "../../conformance/conformance-part.js";

describeConformance<RadioGroupState>("RadioGroup", {
	part: RadioGroup,
	state: {
		on: { disabled: true },
		isOn: ({ disabled }) => disabled,
	},
});
