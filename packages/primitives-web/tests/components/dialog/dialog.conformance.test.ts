// The shared suites Dialog runs as a whole: the popup suite, the detached-triggers suite and the
// dialog suite. Each part's contract runs from that part's own file.
import { Dialog } from "#lib/components/dialog/index.js";

import { describeDetachedTriggersConformance } from "../../conformance/conformance-detached-triggers.js";
import { describeDialogConformance } from "../../conformance/conformance-dialog.js";
import { describePopupConformance } from "../../conformance/conformance-popup.js";
import DialogDemo from "./fixtures/dialog-demo.svelte";

describePopupConformance("Dialog", () => ({
	demo: DialogDemo,
	// `open` goes to the demo's own `open` (bound to the Root), which a spread can't override.
	props: ({ root: { open, ...rootProps } = {}, trigger, portal, popup }) => ({
		open,
		rootProps,
		triggerProps: trigger,
		portalProps: portal,
		popupProps: popup,
	}),
	triggerAction: "click",
	popupRole: "dialog",
}));

describeDetachedTriggersConformance("Dialog", () => ({
	createHandle: Dialog.createHandle,
	Root: Dialog.Root,
	Trigger: Dialog.Trigger,
	Portal: Dialog.Portal,
	Popup: Dialog.Popup,
	Close: Dialog.Close,
	// A real press can't reach the other triggers through a modal dialog's backdrop.
	rootProps: { modal: false },
	openInteractions: ["click"],
	ariaExpanded: true,
	throwOnMissingTrigger: false,
}));

describeDialogConformance("Dialog", () => ({ parts: Dialog, popupRole: "dialog" }));
