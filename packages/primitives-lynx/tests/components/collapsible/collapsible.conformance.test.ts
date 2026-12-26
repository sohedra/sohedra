// The part contract, on Collapsible's parts.
import type { CollapsibleRootState } from "../../../src/index.js";
import { describeConformance } from "../../conformance/conformance-part.js";

const on = { open: true };
const isOn = ({ open }: CollapsibleRootState) => open;

describeConformance("Collapsible.Root", {
	state: { on, off: { open: false }, isOn, className: "ui-open" },
});

describeConformance("Collapsible.Trigger", {
	wrapper: "collapsible",
	state: { on, off: { open: false }, isOn, className: "ui-panel-open" },
	readPress: (part) => part.attribute("class"),
});

describeConformance("Collapsible.Panel", {
	wrapper: "collapsible",
	state: { on, isOn, className: "ui-open" },
});
