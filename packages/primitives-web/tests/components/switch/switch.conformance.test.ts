// The shared suites Switch's parts run: the part contract for Switch.Root and Switch.Thumb, and the
// checked-control suite for Switch.Root.
import type { Component } from "svelte";

import SwitchRoot from "#lib/components/switch/switch-root.svelte";
import SwitchThumb from "#lib/components/switch/switch-thumb.svelte";
import type { SwitchRootState, SwitchThumbState } from "#lib/components/switch/switch-types.js";

import { describeCheckedControl } from "../../conformance/conformance-checked-control.js";
import { describeConformance } from "../../conformance/conformance-part.js";
import type { ConformanceSetup } from "../../conformance/conformance-setup.js";
import SwitchDemo from "./fixtures/switch-demo.svelte";
import SwitchInForm from "./fixtures/switch-in-form.svelte";
import SwitchRootBound from "./fixtures/switch-root-bound.svelte";
import SwitchThumbWrapper from "./fixtures/switch-thumb-wrapper.svelte";

/** Switch.Thumb as the conformance suite sees it: its state is the root's, set by the wrapper. */
const thumbSetup: ConformanceSetup<SwitchThumbState> = {
	part: SwitchThumb as Component<Record<string, unknown>>,
	wrapper: SwitchThumbWrapper,
	defaultTag: "span",
	server: {
		part: {
			url: new URL("../../../src/components/switch/switch-thumb.svelte", import.meta.url).href,
			name: "default",
		},
		wrapper: {
			url: new URL("./fixtures/switch-thumb-wrapper.svelte", import.meta.url).href,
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

describeConformance("Switch.Thumb", () => thumbSetup);

/** Switch.Root as the conformance suite sees it. Its own click handler toggles `checked`. */
const rootSetup: ConformanceSetup<SwitchRootState> = {
	part: SwitchRoot as Component<Record<string, unknown>>,
	defaultTag: "span",
	server: {
		part: {
			url: new URL("../../../src/components/switch/switch-root.svelte", import.meta.url).href,
			name: "default",
		},
	},
	// The render snippet renders a <button>, which Switch.Root only accepts as a native button.
	renderProps: { nativeButton: true },
	state: {
		attribute: "data-checked",
		on: { checked: true },
		off: { checked: false },
		isOn: (state) => state.checked,
	},
	readOwnClick: (element) => element.getAttribute("aria-checked"),
};

describeConformance("Switch.Root", () => rootSetup);

describeCheckedControl("Switch.Root", () => ({
	role: "switch",
	inputType: "checkbox",
	demo: SwitchDemo,
	bound: SwitchRootBound,
	inForm: SwitchInForm,
}));
