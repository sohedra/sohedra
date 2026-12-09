// Combobox.Arrow:

import type { Component } from "svelte";

import type { ComboboxArrowState } from "#lib/components/combobox/combobox-types.js";
import { Combobox } from "#lib/components/combobox/index.js";

import { describeConformance } from "../../conformance/conformance-part.js";
import type {
	ConformanceSetup,
	ConformanceWrapperProps,
} from "../../conformance/conformance-setup.js";
import ComboboxPositionerWrapper from "./fixtures/combobox-positioner-wrapper.svelte";

/** The combobox entry, where the server finds each part. */
const COMBOBOX = new URL("../../../src/components/combobox/index.ts", import.meta.url).href;

const arrowSetup: ConformanceSetup<ComboboxArrowState> = {
	part: Combobox.Arrow as Component<Record<string, unknown>>,
	wrapper: ComboboxPositionerWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "div",
	server: {
		part: { url: COMBOBOX, name: "Combobox.Arrow" },
		wrapper: {
			url: new URL("./fixtures/combobox-positioner-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
	clientOnly: true,
};

describeConformance("Combobox.Arrow", () => arrowSetup);
