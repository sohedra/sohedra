// The part contract, on every part of Drawer that renders a box.
import { Drawer } from "../../../src/index.js";
import { describeConformance, type ConformanceSetup } from "../../conformance/conformance-part.js";
import DrawerWrapper from "./fixtures/drawer-wrapper.svelte";

/** A part of an open drawer, in the part `place` names, with the state it shows while open. */
function inDrawer(
	part: unknown,
	place: string,
	hasState = true,
): ConformanceSetup<{ open: boolean }> {
	return {
		part,
		wrapper: DrawerWrapper,
		state: { on: { in: place, defaultOpen: true }, isOn: ({ open }) => !hasState || open },
	};
}

describeConformance("Drawer.Trigger", inDrawer(Drawer.Trigger, "root"));
describeConformance("Drawer.Portal", inDrawer(Drawer.Portal, "root", false));
describeConformance("Drawer.Backdrop", inDrawer(Drawer.Backdrop, "portal"));
describeConformance("Drawer.Viewport", inDrawer(Drawer.Viewport, "portal"));
describeConformance("Drawer.Popup", inDrawer(Drawer.Popup, "portal"));
describeConformance("Drawer.Title", inDrawer(Drawer.Title, "popup", false));
describeConformance("Drawer.Description", inDrawer(Drawer.Description, "popup", false));
describeConformance("Drawer.Close", inDrawer(Drawer.Close, "popup", false));
describeConformance("Drawer.Content", inDrawer(Drawer.Content, "popup", false));

/** A part that shows whether a drawer around it is open. */
const indents = (part: unknown): ConformanceSetup<{ active: boolean }> => ({
	part,
	wrapper: DrawerWrapper,
	state: { on: { in: "root", defaultOpen: true }, isOn: ({ active }) => active },
});
describeConformance("Drawer.Indent", indents(Drawer.Indent));
describeConformance("Drawer.IndentBackground", indents(Drawer.IndentBackground));
