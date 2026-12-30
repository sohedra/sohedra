// The part contract, on Menubar.
import { Menubar } from "../../../src/index.js";
import { describeConformance } from "../../conformance/conformance-part.js";

describeConformance("Menubar", {
	part: Menubar,
	state: {
		on: { orientation: "vertical" },
		isOn: ({ orientation }: { orientation: string }) => orientation === "vertical",
	},
});
