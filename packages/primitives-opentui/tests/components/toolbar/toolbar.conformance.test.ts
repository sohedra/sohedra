// The part contract, on Toolbar's parts.
import { Toolbar } from "../../../src/index.js";
import { describeConformance } from "../../conformance/conformance-part.js";
import ToolbarWrapper from "./fixtures/toolbar-wrapper.svelte";

const state = {
	on: { orientation: "vertical" },
	isOn: ({ orientation }: { orientation: string }) => orientation === "vertical",
};

describeConformance("Toolbar.Root", { part: Toolbar.Root, state });
describeConformance("Toolbar.Group", { part: Toolbar.Group, wrapper: ToolbarWrapper, state });
describeConformance("Toolbar.Button", { part: Toolbar.Button, wrapper: ToolbarWrapper, state });
describeConformance("Toolbar.Link", { part: Toolbar.Link, wrapper: ToolbarWrapper, state });
describeConformance("Toolbar.Input", {
	part: Toolbar.Input,
	wrapper: ToolbarWrapper,
	isInput: true,
	state,
});
