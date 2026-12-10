// FieldErrorStore: the message while the error is rendered, and the last rendered one while it
// animates out, over a field stand-in in a form stand-in whose errors the tests change; and the
// messages given through `errors`.

import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";

import { type FieldErrorEntry, FieldErrorStore } from "../../../src/components/field/index.js";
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

	describe("errors", () => {
		/** The store with `errors` from `props`, in a field the form gives "Server error". */
		function setupGiven() {
			const form = formStandIn();
			form.state.errors = { email: "Server error" };
			const { field } = fieldStandIn({
				name: "email",
				validityData: { state: { ...DEFAULT_VALIDITY_STATE, valid: null }, error: "", errors: [] },
				form: form.form,
			});
			const props = $state<{ errors: FieldErrorEntry[] | undefined }>({ errors: [] });
			const store = new FieldErrorStore(() => ({ match: true, errors: props.errors }), {
				field,
				platform: createFakePlatform(),
			});
			root(() => store.connect());
			flushSync();
			return { props, store };
		}

		it("shows the given messages instead of match and the form's errors", () => {
			const { props, store } = setupGiven();
			expect(store.rendered).toBe(false);
			props.errors = [{ message: "Taken" }];
			flushSync();
			expect(store.rendered).toBe(true);
			expect(store.message).toBe("Taken");
			props.errors = undefined;
			flushSync();
			expect(store.message).toBe("Server error");
		});

		it("keeps the last given message while the error animates out", () => {
			const { props, store } = setupGiven();
			props.errors = ["Taken", "Too short"];
			flushSync();
			expect(store.message).toEqual(["Taken", "Too short"]);
			props.errors = [];
			flushSync();
			expect(store.rendered).toBe(false);
			expect(store.message).toEqual(["Taken", "Too short"]);
		});
	});
});
