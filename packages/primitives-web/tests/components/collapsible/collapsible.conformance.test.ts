// The part contract Collapsible's parts keep: Root alone, Trigger and Panel inside a root the
// wrapper opens as their `open` prop says. The panel is kept mounted, so it shows its closed state.

import type { Component } from "svelte";

import CollapsiblePanel from "#lib/components/collapsible/collapsible-panel.svelte";
import CollapsibleRoot from "#lib/components/collapsible/collapsible-root.svelte";
import CollapsibleTrigger from "#lib/components/collapsible/collapsible-trigger.svelte";
import type {
	CollapsiblePanelState,
	CollapsibleRootState,
	CollapsibleTriggerState,
} from "#lib/components/collapsible/collapsible-types.js";

import { describeConformance } from "../../conformance/conformance-part.js";
import type { ConformanceSetup } from "../../conformance/conformance-setup.js";
import CollapsibleWrapper from "./fixtures/collapsible-wrapper.svelte";

type Part = Component<Record<string, unknown>>;

const open = { on: { open: true }, off: { open: false } };
const source = (file: string) => ({
	url: new URL(`../../../src/components/collapsible/${file}`, import.meta.url).href,
	name: "default",
});
const wrapper = {
	url: new URL("./fixtures/collapsible-wrapper.svelte", import.meta.url).href,
	name: "default",
};

/** Collapsible.Root as the conformance suite sees it: its state is `open`. */
const rootSetup: ConformanceSetup<CollapsibleRootState> = {
	part: CollapsibleRoot as Part,
	defaultTag: "div",
	server: { part: source("collapsible-root.svelte") },
	state: { attribute: "data-open", ...open, isOn: (state) => state.open },
};

describeConformance("Collapsible.Root", () => rootSetup);

/** Collapsible.Trigger: its own click handler toggles the root, read back from `aria-expanded`. */
const triggerSetup: ConformanceSetup<CollapsibleTriggerState> = {
	part: CollapsibleTrigger as Part,
	wrapper: CollapsibleWrapper,
	defaultTag: "button",
	server: { part: source("collapsible-trigger.svelte"), wrapper },
	state: { attribute: "data-panel-open", ...open, isOn: (state) => state.open },
	readOwnClick: (element) => element.getAttribute("aria-expanded"),
	axe: {
		disable: {
			"aria-valid-attr-value":
				"the wrapper renders no Collapsible.Panel, so the open trigger's `aria-controls` names an absent id",
		},
	},
};

describeConformance("Collapsible.Trigger", () => triggerSetup);

/** Collapsible.Panel, kept mounted so it shows its closed state. */
const panelSetup: ConformanceSetup<CollapsiblePanelState> = {
	part: CollapsiblePanel as Part,
	wrapper: CollapsibleWrapper,
	props: { keepMounted: true },
	defaultTag: "div",
	server: { part: source("collapsible-panel.svelte"), wrapper },
	state: { attribute: "data-open", ...open, isOn: (state) => state.open },
};

describeConformance("Collapsible.Panel", () => panelSetup);
