// The part contract Accordion's parts keep. Item, Header, Trigger and Panel are placed within an
// Accordion.Root (and an Accordion.Item valued "item") whose value the wrapper sets from `open`; the
// panel is kept mounted, so it shows its closed state.

import type { Component } from "svelte";

import AccordionHeader from "#lib/components/accordion/accordion-header.svelte";
import AccordionItem from "#lib/components/accordion/accordion-item.svelte";
import AccordionPanel from "#lib/components/accordion/accordion-panel.svelte";
import AccordionRoot from "#lib/components/accordion/accordion-root.svelte";
import AccordionTrigger from "#lib/components/accordion/accordion-trigger.svelte";
import type {
	AccordionHeaderState,
	AccordionItemState,
	AccordionPanelState,
	AccordionRootState,
	AccordionTriggerState,
} from "#lib/components/accordion/accordion-types.js";

import { describeConformance } from "../../conformance/conformance-part.js";
import type { ConformanceSetup } from "../../conformance/conformance-setup.js";
import AccordionRootWrapper from "./fixtures/accordion-root-wrapper.svelte";
import AccordionWrapper from "./fixtures/accordion-wrapper.svelte";

type Part = Component<Record<string, unknown>>;

const open = { on: { open: true }, off: { open: false } };
// An item's index is `-1` until it registers after mount.
const settledOnMount = { "data-index": { server: "-1", client: "0" } };
const source = (file: string) => ({
	url: new URL(`../../../src/components/accordion/${file}`, import.meta.url).href,
	name: "default",
});
const fixture = (file: string) => ({
	url: new URL(`./fixtures/${file}`, import.meta.url).href,
	name: "default",
});
const wrapper = fixture("accordion-wrapper.svelte");

/** Accordion.Root: its state is `disabled`. */
const rootSetup: ConformanceSetup<AccordionRootState> = {
	part: AccordionRoot as Part,
	defaultTag: "div",
	server: { part: source("accordion-root.svelte") },
	state: {
		attribute: "data-disabled",
		on: { disabled: true },
		off: { disabled: false },
		isOn: (state) => state.disabled,
	},
};

describeConformance("Accordion.Root", () => rootSetup);

/** Accordion.Item, valued "item", in a root the wrapper opens. */
const itemSetup: ConformanceSetup<AccordionItemState> = {
	part: AccordionItem as Part,
	wrapper: AccordionRootWrapper,
	props: { value: "item" },
	settledOnMount,
	defaultTag: "div",
	server: {
		part: source("accordion-item.svelte"),
		wrapper: fixture("accordion-root-wrapper.svelte"),
	},
	state: { attribute: "data-open", ...open, isOn: (state) => state.open },
};

describeConformance("Accordion.Item", () => itemSetup);

/** Accordion.Header, in an item the wrapper opens. */
const headerSetup: ConformanceSetup<AccordionHeaderState> = {
	part: AccordionHeader as Part,
	wrapper: AccordionWrapper,
	settledOnMount,
	defaultTag: "h3",
	server: { part: source("accordion-header.svelte"), wrapper },
	state: { attribute: "data-open", ...open, isOn: (state) => state.open },
};

describeConformance("Accordion.Header", () => headerSetup);

/** Accordion.Trigger: its own click handler toggles the item, read back from `aria-expanded`. */
const triggerSetup: ConformanceSetup<AccordionTriggerState> = {
	part: AccordionTrigger as Part,
	wrapper: AccordionWrapper,
	settledOnMount,
	defaultTag: "button",
	server: { part: source("accordion-trigger.svelte"), wrapper },
	state: { attribute: "data-panel-open", ...open, isOn: (state) => state.open },
	readOwnClick: (element) => element.getAttribute("aria-expanded"),
	axe: {
		disable: {
			"aria-valid-attr-value":
				"the wrapper renders no Accordion.Panel, so the open trigger's `aria-controls` names an absent id",
		},
	},
};

describeConformance("Accordion.Trigger", () => triggerSetup);

/** Accordion.Panel, kept mounted so it shows its closed state. */
const panelSetup: ConformanceSetup<AccordionPanelState> = {
	part: AccordionPanel as Part,
	wrapper: AccordionWrapper,
	props: { keepMounted: true },
	settledOnMount,
	defaultTag: "div",
	server: { part: source("accordion-panel.svelte"), wrapper },
	state: { attribute: "data-open", ...open, isOn: (state) => state.open },
};

describeConformance("Accordion.Panel", () => panelSetup);
