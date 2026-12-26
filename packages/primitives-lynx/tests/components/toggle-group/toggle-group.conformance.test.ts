// The part contract, on ToggleGroup.
import type { ToggleGroupState } from "../../../src/index.js";
import { describeConformance } from "../../conformance/conformance-part.js";

describeConformance<ToggleGroupState>("ToggleGroup", {
	state: {
		on: { multiple: true },
		off: { multiple: false },
		isOn: (state) => state.multiple,
		className: "ui-multiple",
	},
});
