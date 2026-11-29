// Select.Portal's part contract.

import type { Component } from "svelte";

import { Select } from "#lib/components/select/index.js";
import type { SelectPortalState } from "#lib/components/select/select-types.js";

import { describeConformance } from "../../conformance/conformance-part.js";
import type {
	ConformanceSetup,
	ConformanceWrapperProps,
} from "../../conformance/conformance-setup.js";
import SelectRootWrapper from "./fixtures/select-root-wrapper.svelte";

/** The select entry, where the server finds the part. */
const SELECT = new URL("../../../src/components/select/index.ts", import.meta.url).href;

/**
 * Select.Portal as the conformance suite sees it: in an open Root. It resolves its container after
 * mount, so the server leaves it out.
 */
const setup: ConformanceSetup<SelectPortalState> = {
	part: Select.Portal as Component<Record<string, unknown>>,
	wrapper: SelectRootWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "div",
	server: {
		part: { url: SELECT, name: "Select.Portal" },
		wrapper: {
			url: new URL("./fixtures/select-root-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
	clientOnly: true,
};

describeConformance("Select.Portal", () => setup);
