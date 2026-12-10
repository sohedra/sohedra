// The part contract for Input, rendered without a Field.
import type { Component } from "svelte";

import { Input } from "#lib/components/input/index.js";
import type { InputState } from "#lib/components/input/index.js";

import { describeConformance } from "../../conformance/conformance-part.js";
import type { ConformanceSetup } from "../../conformance/conformance-setup.js";

/**
 * Input as the conformance suite sees it, without a Field. Its own handlers show only in a Field:
 * Field.Control's conformance runs them.
 */
const inputConformance: ConformanceSetup<InputState> = {
	part: Input as Component<Record<string, unknown>>,
	defaultTag: "input",
	childless: true,
	server: {
		part: {
			url: new URL("../../../src/components/input/input.svelte", import.meta.url).href,
			name: "default",
		},
	},
	state: {
		attribute: "data-disabled",
		on: { disabled: true },
		off: { disabled: false },
		isOn: (state) => state.disabled,
	},
	axe: { props: { "aria-label": "Input" } },
};

describeConformance("Input", () => inputConformance);
