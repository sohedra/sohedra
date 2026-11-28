// FieldErrorStore: the message while the error is rendered, and the last rendered one while it
// animates out, over a field stand-in in a form stand-in whose errors the tests change.

import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";

import { FieldErrorStore } from "../../../src/components/field/index.js";
import { DEFAULT_VALIDITY_STATE } from "../../../src/foundation/form/index.js";
import { root } from "../../kit/kit-effects.svelte.js";
import { createFakePlatform } from "../../kit/kit-fake-platform.js";
import { fieldStandIn, formStandIn } from "../../kit/kit-form.svelte.js";

/** The store as Field.Error builds it, connected, in a field named `email`. */
function setup() {
	const form = formStandIn();
	const { field } = fieldStandIn({
		name: "email",
		validityData: { state: { ...DEFAULT_VALIDITY_STATE, valid: null }, error: "", errors: [] },
		form: form.form,
	});
	const store = new FieldErrorStore(() => ({ match: undefined }), {
		field,
		platform: createFakePlatform(),
	});
	root(() => store.connect());
	flushSync();
	return { formState: form.state, store };
}

describe("FieldErrorStore", () => {
	describe("message", () => {
		it("keeps the last rendered message while the error animates out", () => {
			const { formState, store } = setup();
			formState.errors = { email: "Required" };
			flushSync();
			expect(store.rendered).toBe(true);
			expect(store.message).toBe("Required");
			formState.errors = {};
			flushSync();
			expect(store.rendered).toBe(false);
			expect(store.message).toBe("Required");
		});

		// Svelte re-runs a derived read in an effect teardown with the values from before the flush. A
		// message remembered while deriving rewound there to the one shown before.
		it("keeps the latest message when an effect teardown reads it", () => {
			const { formState, store } = setup();
			formState.errors = { email: "Required" };
			flushSync();
			const seen: unknown[] = [];
			root(() => {
				$effect(() => {
					void store.message;
					return () => {
						seen.push(store.message);
					};
				});
			});
			flushSync();
			formState.errors = { email: "Too short" };
			flushSync();
			expect(store.message).toBe("Too short");
			formState.errors = {};
			flushSync();
			expect(seen).toContain("Required");
			expect(store.message).toBe("Too short");
		});
	});
});
