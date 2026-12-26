// The part contract, on Accordion's parts.
import { Accordion, type AccordionItemState, type AccordionRootState } from "../../../src/index.js";
import { describeConformance } from "../../conformance/conformance-part.js";
import AccordionItemWrapper from "./fixtures/accordion-item-wrapper.svelte";
import AccordionWrapper from "./fixtures/accordion-wrapper.svelte";

const on = { value: ["one"] };
const isOn = ({ open }: AccordionItemState) => open;

describeConformance<AccordionRootState>("Accordion.Root", {
	part: Accordion.Root,
	state: {
		on: { disabled: true },
		isOn: ({ disabled }) => disabled,
	},
});

describeConformance("Accordion.Item", {
	part: Accordion.Item,
	wrapper: AccordionWrapper,
	props: { value: "one" },
	state: { on, isOn },
});

describeConformance("Accordion.Header", {
	part: Accordion.Header,
	wrapper: AccordionItemWrapper,
	state: { on, isOn },
});

describeConformance("Accordion.Trigger", {
	part: Accordion.Trigger,
	wrapper: AccordionItemWrapper,
	pressable: true,
	state: { on, isOn },
});

describeConformance("Accordion.Panel", {
	part: Accordion.Panel,
	wrapper: AccordionItemWrapper,
	state: { on, isOn },
});
