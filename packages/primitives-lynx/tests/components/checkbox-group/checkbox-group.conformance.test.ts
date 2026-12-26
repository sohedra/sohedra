// The part contract, on CheckboxGroup.
import type { CheckboxGroupState } from "../../../src/index.js";
import { describeConformance } from "../../conformance/conformance-part.js";

describeConformance<CheckboxGroupState>("CheckboxGroup", {
	state: {
		on: { disabled: true },
		off: { disabled: false },
		className: "ui-disabled",
		isOn: ({ disabled }) => disabled,
	},
});
