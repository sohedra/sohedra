// The part contract ToggleGroup keeps.

import type { Component } from "svelte";

import type { ToggleGroupState } from "#lib/components/toggle-group/index.js";
import ToggleGroup from "#lib/components/toggle-group/toggle-group.svelte";

import { describeConformance } from "../../conformance/conformance-part.js";
import type { ConformanceSetup } from "../../conformance/conformance-setup.js";

const setup: ConformanceSetup<ToggleGroupState> = {
	part: ToggleGroup as Component<Record<string, unknown>>,
	defaultTag: "div",
	server: {
		part: {
			url: new URL("../../../src/components/toggle-group/toggle-group.svelte", import.meta.url)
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

describeConformance("ToggleGroup", () => setup);
