// The part contract, on Accordion's parts.
import type { AccordionItemState, AccordionRootState } from "../../../src/index.js";
import { describeConformance } from "../../conformance/conformance-part.js";

const on = { value: ["one"] };
const isOn = ({ open }: AccordionItemState) => open;

describeConformance<AccordionRootState>("Accordion.Root", {
	state: {
		on: { disabled: true },
		off: { disabled: false },
		className: "ui-disabled",
		isOn: ({ disabled }) => disabled,
	},
});

describeConformance("Accordion.Item", {
	wrapper: "accordion",
	props: { value: "one" },
	state: { on, isOn, off: { value: [] }, className: "ui-open" },
});

describeConformance("Accordion.Header", {
	wrapper: "accordion-item",
	state: { on, isOn, off: { value: [] }, className: "ui-open" },
});

describeConformance("Accordion.Trigger", {
	wrapper: "accordion-item",
	readPress: (part) => part.attribute("class"),
	state: { on, isOn, off: { value: [] }, className: "ui-panel-open" },
});

describeConformance("Accordion.Panel", {
	wrapper: "accordion-item",
	state: { on, isOn, className: "ui-open" },
});
