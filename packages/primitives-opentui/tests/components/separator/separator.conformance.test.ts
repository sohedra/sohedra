// The part contract, on Separator, which has nothing else to test.
import { Separator, type SeparatorState } from "../../../src/index.js";
import { describeConformance } from "../../conformance/conformance-part.js";

describeConformance<SeparatorState>("Separator", {
	part: Separator,
	state: {
		on: { orientation: "vertical" },
		isOn: (state) => state.orientation === "vertical",
	},
});
