// FieldErrorStore: the message while the error is rendered, and the last rendered one while it
// animates out. The field is a stub with only what the store reads: form errors, validity, state.
import { flushSync } from "svelte";
import { afterEach, describe, expect, it } from "vitest";

import { FieldErrorStore } from "../../../src/components/field/index.js";
import {
	DEFAULT_VALIDITY_STATE,
	type FieldRootView as FieldRootContextValue,
	type FormErrors,
} from "../../../src/foundation/form/index.js";
import { createFakePlatform } from "../../kit/kit-fake-platform.js";

const roots: (() => void)[] = [];

afterEach(() => {
	roots.splice(0).forEach((cleanup) => cleanup());
});

function setup() {
	const s = $state({ errors: {} as FormErrors });
	const field = {
		name: "email",
		scheduler: createFakePlatform().scheduler,
		state: { disabled: false },
		form: {
			get errors() {
				return s.errors;
			},
		},
		validityData: {
			state: { ...DEFAULT_VALIDITY_STATE, valid: null },
			error: "",
			errors: [],
		},
	} as unknown as FieldRootContextValue;
	const store = new FieldErrorStore(() => ({ match: undefined }), {
		field,
		platform: createFakePlatform(),
	});
	roots.push($effect.root(() => store.connect()));
	flushSync();
	return { s, store };
}

describe("FieldErrorStore.message", () => {
	it("keeps the last rendered message while the error animates out", () => {
		const { s, store } = setup();
		s.errors = { email: "Required" };
		flushSync();
		expect(store.rendered).toBe(true);
		expect(store.message).toBe("Required");
		s.errors = {};
		flushSync();
		expect(store.rendered).toBe(false);
		expect(store.message).toBe("Required");
	});

	// Svelte re-runs a derived read in an effect teardown with the values from before the flush. A
	// message remembered while deriving rewound there to the one shown before.
	it("keeps the latest message when an effect teardown reads it", () => {
		const { s, store } = setup();
		s.errors = { email: "Required" };
		flushSync();
		const seen: unknown[] = [];
		roots.push(
			$effect.root(() => {
				$effect(() => {
					void store.message;
					return () => {
						seen.push(store.message);
					};
				});
			}),
		);
		flushSync();
		s.errors = { email: "Too short" };
		flushSync();
		expect(store.message).toBe("Too short");
		s.errors = {};
		flushSync();
		expect(seen).toContain("Required");
		expect(store.message).toBe("Too short");
	});
});
