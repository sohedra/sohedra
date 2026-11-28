// The part contract for Form, a part with empty state.
import type { Component } from "svelte";

import { Form } from "#lib/components/form/index.js";
import type { FormState } from "#lib/components/form/index.js";

import { describeConformance } from "../../conformance/conformance-part.js";
import type { ConformanceSetup } from "../../conformance/conformance-setup.js";

/** Form as the conformance suite sees it: its state is empty, so there is no state to toggle. */
const formConformance: ConformanceSetup<FormState> = {
	part: Form as unknown as Component<Record<string, unknown>>,
	defaultTag: "form",
	server: {
		part: {
			url: new URL("../../../src/components/form/form.svelte", import.meta.url).href,
			name: "default",
		},
	},
};

describeConformance("Form", () => formConformance);
