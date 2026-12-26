// The part contract, on Toolbar's parts.
import { describeConformance } from "../../conformance/conformance-part.js";

const state = {
	on: { orientation: "vertical" },
	isOn: ({ orientation }: { orientation: string }) => orientation === "vertical",
	className: "ui-orientation-vertical",
};

describeConformance("Toolbar.Root", { state });
describeConformance("Toolbar.Group", { wrapper: "toolbar", state });
describeConformance("Toolbar.Button", { wrapper: "toolbar", state });
describeConformance("Toolbar.Link", { wrapper: "toolbar", state });
describeConformance("Toolbar.Input", { wrapper: "toolbar", tag: "input", state });
