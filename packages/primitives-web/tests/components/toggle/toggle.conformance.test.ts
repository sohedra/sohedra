// The part contract Toggle keeps. Its own click handler flips `pressed`.

import type { Component } from "svelte";

import type { ToggleState } from "#lib/components/toggle/index.js";
import Toggle from "#lib/components/toggle/toggle.svelte";

import { describeConformance } from "../../conformance/conformance-part.js";
import type { ConformanceSetup } from "../../conformance/conformance-setup.js";

const setup: ConformanceSetup<ToggleState> = {
	part: Toggle as Component<Record<string, unknown>>,
	defaultTag: "button",
	server: {
		part: {
			url: new URL("../../../src/components/toggle/toggle.svelte", import.meta.url).href,
			name: "default",
		},
	},
	state: {
		attribute: "data-pressed",
		on: { pressed: true },
		off: { pressed: false },
		isOn: (state) => state.pressed,
	},
	readOwnClick: (element) => element.getAttribute("aria-pressed"),
};

describeConformance("Toggle", () => setup);
