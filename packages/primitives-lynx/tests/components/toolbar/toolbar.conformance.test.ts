// The part contract, on Toolbar's parts.
import { describeConformance } from "../../conformance/conformance-part.js";

const isVertical = ({ orientation }: { orientation: string }) => orientation === "vertical";
const state = {
	on: { orientation: "vertical" },
	off: { orientation: "horizontal" },
	isOn: isVertical,
	className: "ui-orientation-vertical",
};

describeConformance("Toolbar.Root", { state });
describeConformance("Toolbar.Group", { wrapper: "toolbar", state });
describeConformance("Toolbar.Button", { wrapper: "toolbar", state });
describeConformance("Toolbar.Link", { wrapper: "toolbar", state });
describeConformance("Toolbar.Input", { wrapper: "toolbar", tag: "input", state });
describeConformance("Toolbar.Separator", {
	wrapper: "toolbar",
	state: { on: state.off, off: state.on, isOn: isVertical, className: state.className },
});
