// The part contract, on ToggleGroup.
import { ToggleGroup, type ToggleGroupState } from "../../../src/index.js";
import { describeConformance } from "../../conformance/conformance-part.js";

describeConformance<ToggleGroupState>("ToggleGroup", {
	part: ToggleGroup,
	state: {
		on: { multiple: true },
		isOn: (state) => state.multiple,
	},
});
