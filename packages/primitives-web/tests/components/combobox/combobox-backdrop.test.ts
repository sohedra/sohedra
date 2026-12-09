// Combobox.Backdrop:

import type { Component } from "svelte";

import type { ComboboxBackdropState } from "#lib/components/combobox/combobox-types.js";
import { Combobox } from "#lib/components/combobox/index.js";

import { describeConformance } from "../../conformance/conformance-part.js";
import type {
	ConformanceSetup,
	ConformanceWrapperProps,
} from "../../conformance/conformance-setup.js";
import ComboboxPortalWrapper from "./fixtures/combobox-portal-wrapper.svelte";

/** The combobox entry, where the server finds each part. */
const COMBOBOX = new URL("../../../src/components/combobox/index.ts", import.meta.url).href;

const backdropSetup: ConformanceSetup<ComboboxBackdropState> = {
	part: Combobox.Backdrop as Component<Record<string, unknown>>,
	wrapper: ComboboxPortalWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "div",
	server: {
		part: { url: COMBOBOX, name: "Combobox.Backdrop" },
		wrapper: {
			url: new URL("./fixtures/combobox-portal-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
	clientOnly: true,
};

describeConformance("Combobox.Backdrop", () => backdropSetup);
