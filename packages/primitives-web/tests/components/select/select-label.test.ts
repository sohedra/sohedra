// Select.Label's part contract; the trigger it names is tested in select.a11y.test.ts and select.ssr.test.ts.

import type { Component } from "svelte";

import { Select } from "#lib/components/select/index.js";
import type { SelectLabelState } from "#lib/components/select/select-types.js";

import { describeConformance } from "../../conformance/conformance-part.js";
import type {
	ConformanceSetup,
	ConformanceWrapperProps,
} from "../../conformance/conformance-setup.js";
import SelectLabelWrapper from "./fixtures/select-label-wrapper.svelte";

/** The select entry, where the server finds the part. */
const SELECT = new URL("../../../src/components/select/index.ts", import.meta.url).href;

/** Select.Label as the conformance suite sees it: before the Trigger of a closed Root. */
const setup: ConformanceSetup<SelectLabelState> = {
	part: Select.Label as Component<Record<string, unknown>>,
	wrapper: SelectLabelWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "div",
	server: {
		part: { url: SELECT, name: "Select.Label" },
		wrapper: {
			url: new URL("./fixtures/select-label-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
};

describeConformance("Select.Label", () => setup);
