// The part contract CheckboxGroup keeps. In a Field the group is the field's control, but its
// focus lives on its checkboxes, so the field-control suite (which focuses the control itself)
// doesn't fit it: its field cases are in checkbox-group.field.test.ts.
import type { Component } from "svelte";

import type { CheckboxGroupState } from "#lib/components/checkbox-group/checkbox-group-types.js";
import CheckboxGroup from "#lib/components/checkbox-group/checkbox-group.svelte";

import { describeConformance } from "../../conformance/conformance-part.js";
import type { ConformanceSetup } from "../../conformance/conformance-setup.js";

/** CheckboxGroup as the conformance suite sees it. */
const groupSetup: ConformanceSetup<CheckboxGroupState> = {
	part: CheckboxGroup as Component<Record<string, unknown>>,
	defaultTag: "div",
	server: {
		part: {
			url: new URL("../../../src/components/checkbox-group/checkbox-group.svelte", import.meta.url)
				.href,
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

describeConformance("CheckboxGroup", () => groupSetup);
