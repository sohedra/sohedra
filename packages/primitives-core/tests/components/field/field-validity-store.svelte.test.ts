// FieldValidityStore: the field's validity combined with its external invalid state, and the
// transition status that follows whether the field is invalid.

import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";

import { FieldValidityStore } from "../../../src/components/field/index.js";
import { DEFAULT_VALIDITY_STATE } from "../../../src/foundation/form/index.js";
import { root } from "../../kit/kit-effects.svelte.js";
import { createFakePlatform } from "../../kit/kit-fake-platform.js";
import { fieldStandIn } from "../../kit/kit-form.svelte.js";

/** The store as Field.Validity builds it, in a field stand-in, on a fake platform. */
function setup() {
	const { field, state } = fieldStandIn({ validityData: { value: "", initialValue: "" } });
	const platform = createFakePlatform();
	const store = new FieldValidityStore({ field, platform });
	return { store, fieldState: state, scheduler: platform.scheduler };
}

describe("FieldValidityStore", () => {
	it("hands its children the validity, invalid once the field fails", () => {
		const { store, fieldState } = setup();
		expect(store.invalid).toBe(false);
		expect(store.state.validity.valid).toBeNull();

		fieldState.validityData = {
			...fieldState.validityData,
			state: { ...DEFAULT_VALIDITY_STATE, valid: false, valueMissing: true },
			error: "Required",
			errors: ["Required"],
		};
		expect(store.invalid).toBe(true);
		expect(store.state.validity.valueMissing).toBe(true);
		expect(store.state.error).toBe("Required");
	});

	it("is invalid while the field's invalid state is set, whatever its validity", () => {
		const { store, fieldState } = setup();
		fieldState.invalid = true;
		expect(store.invalid).toBe(true);
		expect(store.state.validity.valid).toBe(false);
	});

	it("starts the transition when the field becomes invalid, and settles it a frame later", () => {
		const { store, fieldState, scheduler } = setup();
		root(() => store.connect());
		flushSync();
		expect(store.state.transitionStatus).toBeUndefined();

		fieldState.invalid = true;
		flushSync();
		expect(store.state.transitionStatus).toBe("starting");
		scheduler.runFrames();
		flushSync();
		expect(store.state.transitionStatus).toBeUndefined();
	});
});
