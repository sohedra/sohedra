// The part contract RadioGroup keeps. In a Field the group is the field's control, but its focus
// lives on its radios, so the field-control suite (which focuses the control itself) doesn't fit
// it: its field cases are in radio-group.field.test.ts.
import type { Component } from "svelte";

import type { RadioGroupState } from "#lib/components/radio-group/radio-group-types.js";
import RadioGroup from "#lib/components/radio-group/radio-group.svelte";

import { describeConformance } from "../../conformance/conformance-part.js";
import type { ConformanceSetup } from "../../conformance/conformance-setup.js";

/** RadioGroup as the conformance suite sees it. */
const groupSetup: ConformanceSetup<RadioGroupState> = {
	part: RadioGroup as Component<Record<string, unknown>>,
	defaultTag: "div",
	server: {
		part: {
			url: new URL("../../../src/components/radio-group/radio-group.svelte", import.meta.url).href,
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

describeConformance("RadioGroup", () => groupSetup);
