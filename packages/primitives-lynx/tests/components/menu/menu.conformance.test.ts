// The part contract, on every part of Menu that renders an element.
import { describeConformance, type ConformanceSetup } from "../../conformance/conformance-part.js";

/** A part of an open menu, in the part `place` names, with the state it shows while open. */
function inMenu(place: string, hasState = true): ConformanceSetup<{ open: boolean }> {
	return {
		wrapper: "menu",
		state: {
			on: { in: place, defaultOpen: true },
			isOn: ({ open }) => !hasState || open,
			className: hasState ? "ui-open" : undefined,
		},
	};
}

describeConformance("Menu.Trigger", {
	...inMenu("root"),
	state: { ...inMenu("root").state!, className: "ui-popup-open" },
	readPress: (part) => part.text,
});
describeConformance("Menu.Portal", inMenu("root", false));
describeConformance("Menu.Backdrop", inMenu("portal"));
describeConformance("Menu.Popup", inMenu("positioner"));
describeConformance("Menu.Arrow", inMenu("positioner"));
describeConformance("Menu.Viewport", inMenu("popup", false));
describeConformance("Menu.List", { ...inMenu("popup", false), tag: "scroll-view" });
describeConformance("Menu.Item", inMenu("popup", false));
describeConformance("Menu.Group", inMenu("popup", false));
describeConformance("Menu.GroupLabel", inMenu("popup", false));
