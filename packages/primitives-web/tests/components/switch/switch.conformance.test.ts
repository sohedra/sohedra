// The shared suites Switch's parts run: the part contract for Switch.Root and Switch.Thumb, and the
// checked-control and field-control suites for Switch.Root.
import type { Component } from "svelte";
import { userEvent } from "vitest/browser";

import SwitchRoot from "#lib/components/switch/switch-root.svelte";
import SwitchThumb from "#lib/components/switch/switch-thumb.svelte";
import type { SwitchRootState, SwitchThumbState } from "#lib/components/switch/switch-types.js";

import { describeCheckedControl } from "../../conformance/conformance-checked-control.js";
import { describeFieldControl } from "../../conformance/conformance-field-control.js";
import { describeConformance } from "../../conformance/conformance-part.js";
import type { ConformanceSetup } from "../../conformance/conformance-setup.js";
import { hiddenInput } from "../../kit/kit-form.js";
import SwitchDemo from "./fixtures/switch-demo.svelte";
import SwitchInField from "./fixtures/switch-in-field.svelte";
import SwitchInFieldset from "./fixtures/switch-in-fieldset.svelte";
import SwitchInForm from "./fixtures/switch-in-form.svelte";
import SwitchInSohedraForm from "./fixtures/switch-in-sohedra-form.svelte";
import SwitchRootBound from "./fixtures/switch-root-bound.svelte";
import SwitchRootInLabel from "./fixtures/switch-root-in-label.svelte";
import SwitchRootInParent from "./fixtures/switch-root-in-parent.svelte";
import SwitchRootWithLabels from "./fixtures/switch-root-with-labels.svelte";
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
	// The root is a `<span>`: its button semantics press it on Enter's keydown and Space's keyup.
	ownHandlers: {
		keydown: {
			fire: async (element) => {
				element.focus();
				await userEvent.keyboard("{Enter}");
			},
			read: (element) => element.getAttribute("aria-checked"),
		},
		keyup: {
			fire: async (element) => {
				element.focus();
				await userEvent.keyboard(" ");
			},
			read: (element) => element.getAttribute("aria-checked"),
		},
	},
};

describeConformance("Switch.Root", () => rootSetup);

describeCheckedControl("Switch.Root", () => ({
	role: "switch",
	inputType: "checkbox",
	demo: SwitchDemo,
	bound: SwitchRootBound,
	inForm: SwitchInForm,
	inLabel: SwitchRootInLabel,
	// It needs `labels`, which every case of the suite gives.
	withLabels: SwitchRootWithLabels as unknown as Component<Record<string, unknown>>,
	inParent: SwitchRootInParent,
	inFieldset: SwitchInFieldset,
}));

describeFieldControl("Switch.Root", () => ({
	role: "switch",
	inField: SwitchInField,
	inForm: SwitchInSohedraForm,
	fill: (control) => userEvent.click(control),
	clear: (control) => userEvent.click(control),
	hiddenInput: "checkbox",
	setNative: (container, events) => {
		const input = hiddenInput(container);
		input.checked = true;
		for (const type of events) {
			input.dispatchEvent(new Event(type, { bubbles: true }));
		}
	},
	nativeFilled: (container) => hiddenInput(container).checked,
}));
