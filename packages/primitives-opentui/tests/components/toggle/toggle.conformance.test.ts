// The part contract, on Toggle.
import { Toggle, type ToggleState } from "../../../src/index.js";
import { describeConformance } from "../../conformance/conformance-part.js";

describeConformance<ToggleState>("Toggle", {
	part: Toggle,
	state: {
		on: { defaultPressed: true },
		isOn: (state) => state.pressed,
	},
	pressable: true,
});
