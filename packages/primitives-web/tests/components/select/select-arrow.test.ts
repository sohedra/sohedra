// Select.Arrow's part contract: it has no behaviour of its own beyond the shared arrow's.

import type { Component } from "svelte";

import { Select } from "#lib/components/select/index.js";
import type { SelectArrowState } from "#lib/components/select/select-types.js";

import { describeConformance } from "../../conformance/conformance-part.js";
import type {
	ConformanceSetup,
	ConformanceWrapperProps,
} from "../../conformance/conformance-setup.js";
import SelectArrowWrapper from "./fixtures/select-arrow-wrapper.svelte";

/** The select entry, where the server finds the part. */
const SELECT = new URL("../../../src/components/select/index.ts", import.meta.url).href;

/** Select.Arrow as the conformance suite sees it: in an open Root > Positioner. */
const setup: ConformanceSetup<SelectArrowState> = {
	part: Select.Arrow as Component<Record<string, unknown>>,
	wrapper: SelectArrowWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "div",
	server: {
		part: { url: SELECT, name: "Select.Arrow" },
		wrapper: {
			url: new URL("./fixtures/select-arrow-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
};

describeConformance("Select.Arrow", () => setup);
