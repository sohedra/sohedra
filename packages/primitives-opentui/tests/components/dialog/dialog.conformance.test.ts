// The part contract, on every part of Dialog that renders a box.
import { Dialog } from "../../../src/index.js";
import { describeConformance, type ConformanceSetup } from "../../conformance/conformance-part.js";
import DialogWrapper from "./fixtures/dialog-wrapper.svelte";

/** A part of an open dialog, in the part `place` names, with the state it shows while open. */
function inDialog(
	part: unknown,
	place: string,
	hasState = true,
): ConformanceSetup<{ open: boolean }> {
	return {
		part,
		wrapper: DialogWrapper,
		state: { on: { in: place, defaultOpen: true }, isOn: ({ open }) => !hasState || open },
	};
}

describeConformance("Dialog.Trigger", inDialog(Dialog.Trigger, "root"));
describeConformance("Dialog.Portal", inDialog(Dialog.Portal, "root", false));
describeConformance("Dialog.Backdrop", inDialog(Dialog.Backdrop, "portal"));
describeConformance("Dialog.Viewport", inDialog(Dialog.Viewport, "portal"));
describeConformance("Dialog.Popup", inDialog(Dialog.Popup, "portal"));
describeConformance("Dialog.Title", inDialog(Dialog.Title, "popup", false));
describeConformance("Dialog.Description", inDialog(Dialog.Description, "popup", false));
describeConformance("Dialog.Close", inDialog(Dialog.Close, "popup", false));
