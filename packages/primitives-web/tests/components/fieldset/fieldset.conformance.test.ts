// The part contract for Fieldset's parts: Fieldset.Root alone, Fieldset.Legend inside a Root.
import type { Component } from "svelte";

import FieldsetLegend from "#lib/components/fieldset/fieldset-legend.svelte";
import FieldsetRoot from "#lib/components/fieldset/fieldset-root.svelte";
import type { FieldsetLegendState, FieldsetRootState } from "#lib/components/fieldset/index.js";

import { describeConformance } from "../../conformance/conformance-part.js";
import type { ConformanceSetup } from "../../conformance/conformance-setup.js";
import FieldsetLegendWrapper from "./fixtures/fieldset-legend-wrapper.svelte";

/** Fieldset.Root as the conformance suite sees it. */
const fieldsetRootConformance: ConformanceSetup<FieldsetRootState> = {
	part: FieldsetRoot as Component<Record<string, unknown>>,
	defaultTag: "fieldset",
	server: {
		part: {
			url: new URL("../../../src/components/fieldset/fieldset-root.svelte", import.meta.url).href,
			name: "default",
		},
	},
	state: {
		attribute: "data-disabled",
		on: { disabled: true },
		off: { disabled: false },
		isOn: (state) => state.disabled,
	},
};

/** Fieldset.Legend as the conformance suite sees it: its state is the root's, set by the wrapper. */
const fieldsetLegendConformance: ConformanceSetup<FieldsetLegendState> = {
	part: FieldsetLegend as Component<Record<string, unknown>>,
	wrapper: FieldsetLegendWrapper,
	defaultTag: "div",
	server: {
		part: {
			url: new URL("../../../src/components/fieldset/fieldset-legend.svelte", import.meta.url).href,
			name: "default",
		},
		wrapper: {
			url: new URL("./fixtures/fieldset-legend-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
	state: {
		attribute: "data-disabled",
		on: { disabled: true },
		off: { disabled: false },
		isOn: (state) => state.disabled,
	},
};

describeConformance("Fieldset.Root", () => fieldsetRootConformance);
describeConformance("Fieldset.Legend", () => fieldsetLegendConformance);
