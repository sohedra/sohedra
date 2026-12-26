// The part contract, on CheckboxGroup.
import { CheckboxGroup, type CheckboxGroupState } from "../../../src/index.js";
import { describeConformance } from "../../conformance/conformance-part.js";

describeConformance<CheckboxGroupState>("CheckboxGroup", {
	part: CheckboxGroup,
	state: {
		on: { disabled: true },
		isOn: ({ disabled }) => disabled,
	},
});
