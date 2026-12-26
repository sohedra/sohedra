// The part contract, on Collapsible's parts.
import { Collapsible, type CollapsibleRootState } from "../../../src/index.js";
import { describeConformance } from "../../conformance/conformance-part.js";
import CollapsibleWrapper from "./fixtures/collapsible-wrapper.svelte";

const on = { open: true };
const isOn = ({ open }: CollapsibleRootState) => open;

describeConformance("Collapsible.Root", {
	part: Collapsible.Root,
	state: { on, isOn },
});

describeConformance("Collapsible.Trigger", {
	part: Collapsible.Trigger,
	wrapper: CollapsibleWrapper,
	state: { on, isOn },
	pressable: true,
});

describeConformance("Collapsible.Panel", {
	part: Collapsible.Panel,
	wrapper: CollapsibleWrapper,
	state: { on, isOn },
});
