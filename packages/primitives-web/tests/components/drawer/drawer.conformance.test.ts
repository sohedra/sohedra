// The shared suite Drawer runs as a whole: the popup suite. Each part's contract runs from that
// part's own file.

import { describePopupConformance } from "../../conformance/conformance-popup.js";
import DrawerDemo from "./fixtures/drawer-demo.svelte";

describePopupConformance("Drawer", () => ({
	demo: DrawerDemo,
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
