// The part contract, on every part of Drawer that renders an element.
import { describeConformance, type ConformanceSetup } from "../../conformance/conformance-part.js";

/** A part of an open drawer, in the part `place` names, with the state it shows while open. */
function inDrawer(place: string, hasState = true): ConformanceSetup<{ open: boolean }> {
	return {
		wrapper: "drawer",
		state: {
			on: { in: place, defaultOpen: true },
			isOn: ({ open }) => !hasState || open,
			className: hasState ? "ui-open" : undefined,
		},
	};
}

const trigger = inDrawer("root");
describeConformance("Drawer.Trigger", {
	...trigger,
	state: { ...trigger.state!, className: "ui-popup-open" },
	readPress: (part) => part.text,
});
describeConformance("Drawer.Portal", inDrawer("root", false));
describeConformance("Drawer.Backdrop", inDrawer("portal"));
describeConformance("Drawer.Viewport", inDrawer("portal"));
describeConformance("Drawer.Popup", inDrawer("portal"));
describeConformance("Drawer.Title", inDrawer("popup", false));
describeConformance("Drawer.Description", inDrawer("popup", false));
describeConformance("Drawer.Close", inDrawer("popup", false));
describeConformance("Drawer.Content", inDrawer("popup", false));

/** A part that shows whether a drawer around it is open. */
const indents: ConformanceSetup<{ active: boolean }> = {
	wrapper: "drawer",
	state: {
		on: { in: "root", defaultOpen: true },
		isOn: ({ active }) => active,
		className: "ui-active",
	},
};
describeConformance("Drawer.Indent", indents);
describeConformance("Drawer.IndentBackground", indents);
