// Combobox.Portal:

import type { Component } from "svelte";

import type { ComboboxPortalState } from "#lib/components/combobox/combobox-types.js";
import { Combobox } from "#lib/components/combobox/index.js";

import { describeConformance } from "../../conformance/conformance-part.js";
import type {
	ConformanceSetup,
	ConformanceWrapperProps,
} from "../../conformance/conformance-setup.js";
import ComboboxOpenRootWrapper from "./fixtures/combobox-open-root-wrapper.svelte";

/** The combobox entry, where the server finds each part. */
const COMBOBOX = new URL("../../../src/components/combobox/index.ts", import.meta.url).href;

const portalSetup: ConformanceSetup<ComboboxPortalState> = {
	part: Combobox.Portal as Component<Record<string, unknown>>,
	wrapper: ComboboxOpenRootWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "div",
	server: {
		part: { url: COMBOBOX, name: "Combobox.Portal" },
		wrapper: {
			url: new URL("./fixtures/combobox-open-root-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
	clientOnly: true,
};

describeConformance("Combobox.Portal", () => portalSetup);
