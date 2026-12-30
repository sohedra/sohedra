// The part contract, on ContextMenu's own trigger: its other parts are Menu's.
import { ContextMenu } from "../../../src/index.js";
import { describeConformance } from "../../conformance/conformance-part.js";
import ContextMenuWrapper from "./fixtures/context-menu-wrapper.svelte";

describeConformance("ContextMenu.Trigger", {
	part: ContextMenu.Trigger,
	wrapper: ContextMenuWrapper,
	state: { on: { defaultOpen: true }, isOn: ({ open }: { open: boolean }) => open },
});
