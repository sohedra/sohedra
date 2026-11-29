// The shared suites Radio's parts run: the part contract for Radio.Root and Radio.Indicator, and
// the checked-control suite's cases for a control a press only checks, for Radio.Root.
import type { Component } from "svelte";

import RadioIndicator from "#lib/components/radio/radio-indicator.svelte";
import RadioRoot from "#lib/components/radio/radio-root.svelte";
import type { RadioIndicatorState, RadioRootState } from "#lib/components/radio/radio-types.js";

import { describeCheckedControl } from "../../conformance/conformance-checked-control.js";
import { describeConformance } from "../../conformance/conformance-part.js";
import type { ConformanceSetup } from "../../conformance/conformance-setup.js";
import RadioDemo from "./fixtures/radio-demo.svelte";
import RadioInFieldset from "./fixtures/radio-in-fieldset.svelte";
import RadioIndicatorWrapper from "./fixtures/radio-indicator-wrapper.svelte";
import RadioRootInLabel from "./fixtures/radio-root-in-label.svelte";
import RadioRootInParent from "./fixtures/radio-root-in-parent.svelte";
import RadioRootWithLabels from "./fixtures/radio-root-with-labels.svelte";

/**
 * Radio.Root as the conformance suite sees it: outside a group, a radio is checked only when its
 * value is `""`.
 */
const rootSetup: ConformanceSetup<RadioRootState> = {
	part: RadioRoot as unknown as Component<Record<string, unknown>>,
	defaultTag: "span",
	server: {
		part: {
			url: new URL("../../../src/components/radio/radio-root.svelte", import.meta.url).href,
			name: "default",
		},
	},
	// The render snippet renders a <button>, which Radio.Root only accepts as a native button.
	renderProps: { nativeButton: true },
	state: {
		attribute: "data-checked",
		on: { value: "" },
		off: { value: "off" },
		isOn: (state) => state.checked,
	},
};

describeConformance("Radio.Root", () => rootSetup);

/**
 * Radio.Indicator as the conformance suite sees it: its state is the root's, set by the wrapper.
 * Kept mounted, so it renders while unchecked too.
 */
const indicatorSetup: ConformanceSetup<RadioIndicatorState> = {
	part: RadioIndicator as Component<Record<string, unknown>>,
	wrapper: RadioIndicatorWrapper,
	props: { keepMounted: true },
	defaultTag: "span",
	server: {
		part: {
			url: new URL("../../../src/components/radio/radio-indicator.svelte", import.meta.url).href,
			name: "default",
		},
		wrapper: {
			url: new URL("./fixtures/radio-indicator-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
	state: {
		attribute: "data-checked",
		on: { checked: true },
		off: { checked: false },
		isOn: (state) => state.checked,
	},
};

describeConformance("Radio.Indicator", () => indicatorSetup);

describeCheckedControl("Radio.Root", () => ({
	role: "radio",
	inputType: "radio",
	checksOnly: true,
	changeProp: "onValueChange",
	demo: RadioDemo as Component<Record<string, unknown>>,
	inLabel: RadioRootInLabel,
	// It needs `labels`, which every case of the suite gives.
	withLabels: RadioRootWithLabels as unknown as Component<Record<string, unknown>>,
	inParent: RadioRootInParent,
	inFieldset: RadioInFieldset,
}));
