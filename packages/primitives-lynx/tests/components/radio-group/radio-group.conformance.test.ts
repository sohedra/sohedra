// The part contract, on RadioGroup.
import type { RadioGroupState } from "../../../src/index.js";
import { describeConformance } from "../../conformance/conformance-part.js";

describeConformance<RadioGroupState>("RadioGroup", {
	state: {
		on: { disabled: true },
		off: { disabled: false },
		className: "ui-disabled",
		isOn: ({ disabled }) => disabled,
	},
});
