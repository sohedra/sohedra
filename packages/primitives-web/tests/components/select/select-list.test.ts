// Select.List's part contract; the list it scrolls is tested by the list suite in select.conformance.test.ts.

import type { Component } from "svelte";

import { Select } from "#lib/components/select/index.js";
import type { SelectListState } from "#lib/components/select/select-types.js";

import { describeConformance } from "../../conformance/conformance-part.js";
import type {
	ConformanceSetup,
	ConformanceWrapperProps,
} from "../../conformance/conformance-setup.js";
import SelectListWrapper from "./fixtures/select-list-wrapper.svelte";

/** The select entry, where the server finds the part. */
const SELECT = new URL("../../../src/components/select/index.ts", import.meta.url).href;

/**
 * Select.List as the conformance suite sees it: in an open Root > Portal > Positioner > Popup. The
 * Portal renders after mount only, so the server leaves the list out.
 */
const setup: ConformanceSetup<SelectListState> = {
	part: Select.List as Component<Record<string, unknown>>,
	wrapper: SelectListWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "div",
	server: {
		part: { url: SELECT, name: "Select.List" },
		wrapper: {
			url: new URL("./fixtures/select-list-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
	clientOnly: true,
	axe: {
		props: { "aria-label": "Options" },
		disable: {
			"aria-required-children":
				"the wrapper renders the list without items; select.a11y.test.ts renders it with options",
		},
	},
};

describeConformance("Select.List", () => setup);
