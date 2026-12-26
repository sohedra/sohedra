// The part contract, on Separator, which has nothing else to test.
import type { SeparatorState } from "../../../src/index.js";
import { describeConformance } from "../../conformance/conformance-part.js";

describeConformance<SeparatorState>("Separator", {
	state: {
		on: { orientation: "vertical" },
		off: { orientation: "horizontal" },
		isOn: (state) => state.orientation === "vertical",
		className: "ui-orientation-vertical",
	},
});
