// Select.Backdrop's part contract: its open state, shown as `data-open`.

import type { Component } from "svelte";

import { Select } from "#lib/components/select/index.js";
import type { SelectBackdropState } from "#lib/components/select/select-types.js";

import { describeConformance } from "../../conformance/conformance-part.js";
import type {
	ConformanceSetup,
	ConformanceWrapperProps,
} from "../../conformance/conformance-setup.js";
import SelectRootWrapper from "./fixtures/select-root-wrapper.svelte";

/** The select entry, where the server finds the part. */
const SELECT = new URL("../../../src/components/select/index.ts", import.meta.url).href;

/** Select.Backdrop as the conformance suite sees it: in a Root whose `open` the state props set. */
const setup: ConformanceSetup<SelectBackdropState> = {
	part: Select.Backdrop as Component<Record<string, unknown>>,
	wrapper: SelectRootWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "div",
	server: {
		part: { url: SELECT, name: "Select.Backdrop" },
		wrapper: {
			url: new URL("./fixtures/select-root-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
	state: {
		attribute: "data-open",
		on: { open: true },
		off: { open: false },
		isOn: (state) => state.open,
	},
};

describeConformance("Select.Backdrop", () => setup);
