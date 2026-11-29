// The shared suites Checkbox's parts run: the part contract for Checkbox.Root and
// Checkbox.Indicator, and the checked-control and field-control suites for Checkbox.Root.
import type { Component } from "svelte";
import { userEvent } from "vitest/browser";

import CheckboxIndicator from "#lib/components/checkbox/checkbox-indicator.svelte";
import CheckboxRoot from "#lib/components/checkbox/checkbox-root.svelte";
import type {
	CheckboxIndicatorState,
	CheckboxRootState,
} from "#lib/components/checkbox/checkbox-types.js";

import { describeCheckedControl } from "../../conformance/conformance-checked-control.js";
import { describeFieldControl } from "../../conformance/conformance-field-control.js";
import { describeConformance } from "../../conformance/conformance-part.js";
import type { ConformanceSetup } from "../../conformance/conformance-setup.js";
import { hiddenInput } from "../../kit/kit-form.js";
import CheckboxDemo from "./fixtures/checkbox-demo.svelte";
import CheckboxInField from "./fixtures/checkbox-in-field.svelte";
import CheckboxInFieldset from "./fixtures/checkbox-in-fieldset.svelte";
import CheckboxInForm from "./fixtures/checkbox-in-form.svelte";
import CheckboxInSohedraForm from "./fixtures/checkbox-in-sohedra-form.svelte";
import CheckboxIndicatorWrapper from "./fixtures/checkbox-indicator-wrapper.svelte";
import CheckboxRootBound from "./fixtures/checkbox-root-bound.svelte";
import CheckboxRootInLabel from "./fixtures/checkbox-root-in-label.svelte";
import CheckboxRootInParent from "./fixtures/checkbox-root-in-parent.svelte";
import CheckboxRootWithLabels from "./fixtures/checkbox-root-with-labels.svelte";

/** Checkbox.Root as the conformance suite sees it. Its own click handler toggles `checked`. */
const rootSetup: ConformanceSetup<CheckboxRootState> = {
	part: CheckboxRoot as Component<Record<string, unknown>>,
	defaultTag: "span",
	server: {
		part: {
			url: new URL("../../../src/components/checkbox/checkbox-root.svelte", import.meta.url).href,
			name: "default",
		},
	},
	// The render snippet renders a <button>, which Checkbox.Root only accepts as a native button.
	renderProps: { nativeButton: true },
	state: {
		attribute: "data-checked",
		on: { checked: true },
		off: { checked: false },
		isOn: (state) => state.checked,
	},
	readOwnClick: (element) => element.getAttribute("aria-checked"),
};

describeConformance("Checkbox.Root", () => rootSetup);

/**
 * Checkbox.Indicator as the conformance suite sees it: its state is the root's, set by the
 * wrapper. Kept mounted, so it renders while unchecked too.
 */
const indicatorSetup: ConformanceSetup<CheckboxIndicatorState> = {
	part: CheckboxIndicator as Component<Record<string, unknown>>,
	wrapper: CheckboxIndicatorWrapper,
	props: { keepMounted: true },
	defaultTag: "span",
	server: {
		part: {
			url: new URL("../../../src/components/checkbox/checkbox-indicator.svelte", import.meta.url)
				.href,
			name: "default",
		},
		wrapper: {
			url: new URL("./fixtures/checkbox-indicator-wrapper.svelte", import.meta.url).href,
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

describeConformance("Checkbox.Indicator", () => indicatorSetup);

describeCheckedControl("Checkbox.Root", () => ({
	role: "checkbox",
	inputType: "checkbox",
	demo: CheckboxDemo,
	bound: CheckboxRootBound,
	inForm: CheckboxInForm,
	inLabel: CheckboxRootInLabel,
	// It needs `labels`, which every case of the suite gives.
	withLabels: CheckboxRootWithLabels as unknown as Component<Record<string, unknown>>,
	inParent: CheckboxRootInParent,
	inFieldset: CheckboxInFieldset,
}));

describeFieldControl("Checkbox.Root", () => ({
	role: "checkbox",
	inField: CheckboxInField,
	inForm: CheckboxInSohedraForm,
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
