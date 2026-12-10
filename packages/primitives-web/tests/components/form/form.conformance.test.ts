// The part contract for Form, a part with empty state.
import type { Component } from "svelte";
import { vi } from "vitest";

import { Form } from "#lib/components/form/index.js";
import type { FormState } from "#lib/components/form/index.js";

import { describeConformance } from "../../conformance/conformance-part.js";
import type { ConformanceSetup } from "../../conformance/conformance-setup.js";

const onFormSubmit = vi.fn();

/** Form as the conformance suite sees it: its state is empty, so there is no state to toggle. */
const formConformance: ConformanceSetup<FormState> = {
	part: Form as unknown as Component<Record<string, unknown>>,
	defaultTag: "form",
	// Its own `submit` handler hands the values to `onFormSubmit`.
	ownHandlers: {
		submit: {
			partProps: { onFormSubmit },
			fire: async (form) => {
				// A submit the part's handler skips would load the page: the document stops it.
				const stop = (event: Event) => event.preventDefault();
				form.ownerDocument.addEventListener("submit", stop);
				(form as HTMLFormElement).requestSubmit();
				form.ownerDocument.removeEventListener("submit", stop);
			},
			read: () => onFormSubmit.mock.calls.length,
		},
	},
	server: {
		part: {
			url: new URL("../../../src/components/form/form.svelte", import.meta.url).href,
			name: "default",
		},
	},
};

describeConformance("Form", () => formConformance);
