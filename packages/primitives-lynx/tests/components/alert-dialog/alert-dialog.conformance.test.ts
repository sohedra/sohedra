// The part contract, on every part of AlertDialog that renders an element.
import { describeConformance, type ConformanceSetup } from "../../conformance/conformance-part.js";

/** A part of an open dialog, in the part `place` names, with the state it shows while open. */
function inDialog(place: string, hasState = true): ConformanceSetup<{ open: boolean }> {
	return {
		wrapper: "alert-dialog",
		state: {
			on: { in: place, defaultOpen: true },
			isOn: ({ open }) => !hasState || open,
			className: hasState ? "ui-open" : undefined,
		},
	};
}

const trigger = inDialog("root");
describeConformance("AlertDialog.Trigger", {
	...trigger,
	state: { ...trigger.state!, className: "ui-popup-open" },
	readPress: (part) => part.text,
});
describeConformance("AlertDialog.Portal", inDialog("root", false));
describeConformance("AlertDialog.Backdrop", inDialog("portal"));
describeConformance("AlertDialog.Viewport", inDialog("portal"));
describeConformance("AlertDialog.Popup", inDialog("portal"));
describeConformance("AlertDialog.Title", inDialog("popup", false));
describeConformance("AlertDialog.Description", inDialog("popup", false));
describeConformance("AlertDialog.Close", inDialog("popup", false));
