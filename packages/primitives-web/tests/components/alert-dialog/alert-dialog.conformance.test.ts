// The shared suites AlertDialog runs: the popup suite, the detached-triggers suite and the dialog
// suite. Its parts other than the Root are Dialog's, whose part contracts run from Dialog's files.

import { AlertDialog } from "#lib/components/alert-dialog/index.js";

import { describeDetachedTriggersConformance } from "../../conformance/conformance-detached-triggers.js";
import { describeDialogConformance } from "../../conformance/conformance-dialog.js";
import { describePopupConformance } from "../../conformance/conformance-popup.js";
import AlertDialogDemo from "./fixtures/alert-dialog-demo.svelte";

describePopupConformance("AlertDialog", () => ({
	demo: AlertDialogDemo,
	// `open` goes to the demo's own `open` (bound to the Root), which a spread can't override.
	props: ({ root: { open, ...rootProps } = {}, trigger, portal, popup }) => ({
		open,
		rootProps,
		triggerProps: trigger,
		portalProps: portal,
		popupProps: popup,
	}),
	triggerAction: "click",
	popupRole: "alertdialog",
	ariaHasPopup: "dialog",
}));

describeDetachedTriggersConformance("AlertDialog", () => ({
	createHandle: AlertDialog.createHandle,
	Root: AlertDialog.Root,
	Trigger: AlertDialog.Trigger,
	Portal: AlertDialog.Portal,
	Popup: AlertDialog.Popup,
	Close: AlertDialog.Close,
	// An alert dialog is always modal: its backdrop covers the other triggers while it is open.
	coveredTriggers: true,
	openInteractions: ["click"],
	ariaExpanded: true,
	throwOnMissingTrigger: false,
}));

describeDialogConformance("AlertDialog", () => ({ parts: AlertDialog, popupRole: "alertdialog" }));
