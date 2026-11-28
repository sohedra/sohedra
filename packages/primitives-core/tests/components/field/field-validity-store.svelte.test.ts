// FieldValidityStore: the field's validity combined with its external invalid state, and the
// transition status that follows whether the field is invalid.
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";

import { FieldValidityStore } from "../../../src/components/field/index.js";
import {
	DEFAULT_VALIDITY_STATE,
	type FieldRootView,
	type FieldValidityData,
	NULL_FIELD,
} from "../../../src/foundation/form/index.js";
import { root } from "../../kit/kit-effects.svelte.js";
import { createFakePlatform } from "../../kit/kit-fake-platform.js";

/** A field stub with only what the store reads: its validity and its `invalid` state. */
function createField() {
	const s = $state({
		invalid: false,
		validityData: {
			state: DEFAULT_VALIDITY_STATE,
			error: "",
			errors: [],
			value: "",
			initialValue: "",
		} as FieldValidityData,
	});
	const field: FieldRootView = {
		...NULL_FIELD,
		get invalid() {
			return s.invalid;
		},
		get validityData() {
			return s.validityData;
		},
	};
	return { field, s };
}

describe("FieldValidityStore", () => {
	it("hands its children the validity, invalid once the field fails", () => {
		const { field, s } = createField();
		const store = new FieldValidityStore({ field, platform: createFakePlatform() });
		expect(store.invalid).toBe(false);
		expect(store.state.validity.valid).toBeNull();

		s.validityData = {
			...s.validityData,
			state: { ...DEFAULT_VALIDITY_STATE, valid: false, valueMissing: true },
			error: "Required",
			errors: ["Required"],
		};
		expect(store.invalid).toBe(true);
		expect(store.state.validity.valueMissing).toBe(true);
		expect(store.state.error).toBe("Required");
	});

	it("is invalid while the field's invalid state is set, whatever its validity", () => {
		const { field, s } = createField();
		const store = new FieldValidityStore({ field, platform: createFakePlatform() });
		s.invalid = true;
		expect(store.invalid).toBe(true);
		expect(store.state.validity.valid).toBe(false);
	});

	it("starts the transition when the field becomes invalid, and settles it a frame later", () => {
		const { field, s } = createField();
		const platform = createFakePlatform();
		const store = new FieldValidityStore({ field, platform });
		root(() => store.connect());
		flushSync();
		expect(store.state.transitionStatus).toBeUndefined();

		s.invalid = true;
		flushSync();
		expect(store.state.transitionStatus).toBe("starting");
		platform.scheduler.runFrames();
		flushSync();
		expect(store.state.transitionStatus).toBeUndefined();
	});
});
