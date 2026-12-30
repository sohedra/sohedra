// The part contract, on every part of AlertDialog that renders a box.
import { AlertDialog } from "../../../src/index.js";
import { describeConformance, type ConformanceSetup } from "../../conformance/conformance-part.js";
import AlertDialogWrapper from "./fixtures/alert-dialog-wrapper.svelte";

/** A part of an open dialog, in the part `place` names, with the state it shows while open. */
function inDialog(
	part: unknown,
	place: string,
	hasState = true,
): ConformanceSetup<{ open: boolean }> {
	return {
		part,
		wrapper: AlertDialogWrapper,
		state: { on: { in: place, defaultOpen: true }, isOn: ({ open }) => !hasState || open },
	};
}

describeConformance("AlertDialog.Trigger", inDialog(AlertDialog.Trigger, "root"));
describeConformance("AlertDialog.Portal", inDialog(AlertDialog.Portal, "root", false));
describeConformance("AlertDialog.Backdrop", inDialog(AlertDialog.Backdrop, "portal"));
describeConformance("AlertDialog.Viewport", inDialog(AlertDialog.Viewport, "portal"));
describeConformance("AlertDialog.Popup", inDialog(AlertDialog.Popup, "portal"));
describeConformance("AlertDialog.Title", inDialog(AlertDialog.Title, "popup", false));
describeConformance("AlertDialog.Description", inDialog(AlertDialog.Description, "popup", false));
describeConformance("AlertDialog.Close", inDialog(AlertDialog.Close, "popup", false));
