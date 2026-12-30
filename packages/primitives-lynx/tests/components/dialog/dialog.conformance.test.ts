// The part contract, on every part of Dialog that renders an element.
import { describeConformance, type ConformanceSetup } from "../../conformance/conformance-part.js";

/** A part of an open dialog, in the part `place` names, with the state it shows while open. */
function inDialog(place: string, hasState = true): ConformanceSetup<{ open: boolean }> {
	return {
		wrapper: "dialog",
		state: {
			on: { in: place, defaultOpen: true },
			isOn: ({ open }) => !hasState || open,
			className: hasState ? "ui-open" : undefined,
		},
	};
}

const trigger = inDialog("root");
describeConformance("Dialog.Trigger", {
	...trigger,
	state: { ...trigger.state!, className: "ui-popup-open" },
	readPress: (part) => part.text,
});
describeConformance("Dialog.Portal", inDialog("root", false));
describeConformance("Dialog.Backdrop", inDialog("portal"));
describeConformance("Dialog.Viewport", inDialog("portal"));
describeConformance("Dialog.Popup", inDialog("portal"));
describeConformance("Dialog.Title", inDialog("popup", false));
describeConformance("Dialog.Description", inDialog("popup", false));
describeConformance("Dialog.Close", inDialog("popup", false));
