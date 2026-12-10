// Combobox.Icon:

import type { Component } from "svelte";

import type { ComboboxIconState } from "#lib/components/combobox/combobox-types.js";
import { Combobox } from "#lib/components/combobox/index.js";

import { describeConformance } from "../../conformance/conformance-part.js";
import type {
	ConformanceSetup,
	ConformanceWrapperProps,
} from "../../conformance/conformance-setup.js";
import ComboboxOpenRootWrapper from "./fixtures/combobox-open-root-wrapper.svelte";

/** The combobox entry, where the server finds each part. */
const COMBOBOX = new URL("../../../src/components/combobox/index.ts", import.meta.url).href;

const iconSetup: ConformanceSetup<ComboboxIconState> = {
	part: Combobox.Icon as Component<Record<string, unknown>>,
	wrapper: ComboboxOpenRootWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "span",
	server: {
		part: { url: COMBOBOX, name: "Combobox.Icon" },
		wrapper: {
			url: new URL("./fixtures/combobox-open-root-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
};

describeConformance("Combobox.Icon", () => iconSetup);
