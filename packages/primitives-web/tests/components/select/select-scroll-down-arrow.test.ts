// Select.ScrollDownArrow's part contract; scrolling with it is tested in select-scroll-arrow.test.ts.

import type { Component } from "svelte";

import { Select } from "#lib/components/select/index.js";
import type { SelectScrollDownArrowState } from "#lib/components/select/select-types.js";

import { describeConformance } from "../../conformance/conformance-part.js";
import type {
	ConformanceSetup,
	ConformanceWrapperProps,
} from "../../conformance/conformance-setup.js";
import SelectArrowWrapper from "./fixtures/select-arrow-wrapper.svelte";

/** The select entry, where the server finds the part. */
const SELECT = new URL("../../../src/components/select/index.ts", import.meta.url).href;

/**
 * Select.ScrollDownArrow as the conformance suite sees it: in an open Root > Positioner, kept
 * mounted, since nothing below the items is hidden.
 */
const setup: ConformanceSetup<SelectScrollDownArrowState> = {
	part: Select.ScrollDownArrow as Component<Record<string, unknown>>,
	wrapper: SelectArrowWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "div",
	server: {
		part: { url: SELECT, name: "Select.ScrollDownArrow" },
		wrapper: {
			url: new URL("./fixtures/select-arrow-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
	props: { keepMounted: true },
};

describeConformance("Select.ScrollDownArrow", () => setup);
