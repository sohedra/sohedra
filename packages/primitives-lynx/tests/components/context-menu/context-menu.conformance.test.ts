// The part contract, on ContextMenu's own trigger: its other parts are Menu's.
import { describeConformance } from "../../conformance/conformance-part.js";

describeConformance("ContextMenu.Trigger", {
	wrapper: "context-menu",
	state: {
		on: { defaultOpen: true },
		isOn: ({ open }: { open: boolean }) => open,
		className: "ui-popup-open",
	},
});
