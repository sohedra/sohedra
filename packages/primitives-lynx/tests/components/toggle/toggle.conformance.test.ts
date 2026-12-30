// The part contract, on Toggle.
import type { ToggleState } from "../../../src/index.js";
import { describeConformance } from "../../conformance/conformance-part.js";

describeConformance<ToggleState>("Toggle", {
	state: {
		on: { defaultPressed: true },
		off: { pressed: false },
		isOn: (state) => state.pressed,
		className: "ui-pressed",
	},
	readPress: (part) => part.text,
});
