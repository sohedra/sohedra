// The part contract Tabs' parts keep. List, Tab, Panel and Indicator are placed where they work
// (tabs-part-wrapper.svelte): the wrapper turns the suite's state props into the root's value.

import type { Component } from "svelte";

import TabsIndicator from "#lib/components/tabs/tabs-indicator.svelte";
import TabsList from "#lib/components/tabs/tabs-list.svelte";
import TabsPanel from "#lib/components/tabs/tabs-panel.svelte";
import TabsRoot from "#lib/components/tabs/tabs-root.svelte";
import TabsTab from "#lib/components/tabs/tabs-tab.svelte";
import type {
	TabsIndicatorState,
	TabsListState,
	TabsPanelState,
	TabsRootState,
	TabsTabState,
} from "#lib/components/tabs/tabs-types.js";

import { describeConformance } from "../../conformance/conformance-part.js";
import type {
	ConformanceSetup,
	ConformanceWrapperProps,
} from "../../conformance/conformance-setup.js";
import TabsIndicatorWrapper from "./fixtures/tabs-indicator-wrapper.svelte";
import TabsListWrapper from "./fixtures/tabs-list-wrapper.svelte";
import TabsPanelWrapper from "./fixtures/tabs-panel-wrapper.svelte";
import TabsTabWrapper from "./fixtures/tabs-tab-wrapper.svelte";

type Part = Component<Record<string, unknown>>;
type Wrapper = Component<ConformanceWrapperProps>;

const source = (file: string) => ({
	url: new URL(`../../../src/components/tabs/${file}`, import.meta.url).href,
	name: "default",
});
const fixture = (file: string) => ({
	url: new URL(`./fixtures/${file}`, import.meta.url).href,
	name: "default",
});

// Its data attributes (`data-orientation`, `data-activation-direction`) always carry a value, so
// it has no state attribute to toggle.
const rootSetup: ConformanceSetup<TabsRootState> = {
	part: TabsRoot as Part,
	defaultTag: "div",
	props: { value: 0 },
	server: { part: source("tabs-root.svelte") },
};
describeConformance("Tabs.Root", () => rootSetup);

// Its state has no boolean the suite could toggle.
const listSetup: ConformanceSetup<TabsListState> = {
	part: TabsList as Part,
	wrapper: TabsListWrapper as Wrapper,
	defaultTag: "div",
	server: { part: source("tabs-list.svelte"), wrapper: fixture("tabs-list-wrapper.svelte") },
	axe: {
		disable: {
			"aria-required-children":
				"the harness renders the tab list with a text child, not tabs; tabs.a11y.test renders them",
		},
	},
};
describeConformance("Tabs.List", () => listSetup);

const tabSetup: ConformanceSetup<TabsTabState> = {
	part: TabsTab as unknown as Part,
	wrapper: TabsTabWrapper as Wrapper,
	props: { value: "1" },
	defaultTag: "button",
	server: { part: source("tabs-tab.svelte"), wrapper: fixture("tabs-tab-wrapper.svelte") },
	state: {
		attribute: "data-active",
		on: { active: true },
		off: { active: false },
		isOn: (state) => state.active,
	},
};
describeConformance("Tabs.Tab", () => tabSetup);

// Kept mounted, in a root that selects it unless the props hide it. Its `data-index` (its place
// among the mounted panels) is only known once it has mounted, so the setup gives its own.
const panelSetup: ConformanceSetup<TabsPanelState> = {
	part: TabsPanel as unknown as Part,
	wrapper: TabsPanelWrapper as Wrapper,
	props: { value: 0, keepMounted: true, "data-index": "0" },
	defaultTag: "div",
	server: { part: source("tabs-panel.svelte"), wrapper: fixture("tabs-panel-wrapper.svelte") },
	state: {
		attribute: "data-hidden",
		on: { hiddenPanel: true },
		off: { hiddenPanel: false },
		isOn: (state) => state.hidden,
	},
};
describeConformance("Tabs.Panel", () => panelSetup);

// In a list with an active tab.
const indicatorSetup: ConformanceSetup<TabsIndicatorState> = {
	part: TabsIndicator as Part,
	wrapper: TabsIndicatorWrapper as Wrapper,
	defaultTag: "span",
	server: {
		part: source("tabs-indicator.svelte"),
		wrapper: fixture("tabs-indicator-wrapper.svelte"),
	},
};
describeConformance("Tabs.Indicator", () => indicatorSetup);
