// The part contract for Button: its element, props, handlers, state hook (`data-disabled`), ref,
// render snippet, server rendering and hydration.
import type { Component } from "svelte";

import Button from "#lib/components/button/button.svelte";
import type { ButtonState } from "#lib/components/button/index.js";

import { describeConformance } from "../../conformance/conformance-part.js";
import type { ConformanceSetup } from "../../conformance/conformance-setup.js";

/** Button as the conformance suite sees it. */
const buttonConformance: ConformanceSetup<ButtonState> = {
	part: Button as Component<Record<string, unknown>>,
	defaultTag: "button",
	state: {
		attribute: "data-disabled",
		on: { disabled: true },
		off: { disabled: false },
		isOn: (state) => state.disabled,
	},
	server: {
		part: {
			url: new URL("../../../src/components/button/button.svelte", import.meta.url).href,
			name: "default",
		},
	},
};

describeConformance("Button", () => buttonConformance);
