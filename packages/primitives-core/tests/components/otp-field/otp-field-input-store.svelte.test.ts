// OTPFieldInputStore: a slot's index among its field's slots, and its disabled state.
import { describe, expect, it } from "vitest";

import { OTPFieldInputStore } from "../../../src/components/otp-field/otp-field-input-store.svelte.js";
import { CollectionStore } from "../../../src/foundation/collection/index.js";
import { createFakePlatform } from "../../kit/kit-fake-platform.js";

function setup() {
	// The field fields the slots read.
	const otpField = $state({
		disabled: false,
		slots: new CollectionStore({ order: createFakePlatform().order }),
	});
	const slot = () => new OTPFieldInputStore({ otpField: otpField as never });
	return { otpField, slot };
}

describe("OTPFieldInputStore", () => {
	it("guesses its index from render order", () => {
		const { slot } = setup();
		expect(slot().index).toBe(0);
		expect(slot().index).toBe(1);
	});

	it("is disabled with its field", () => {
		const { otpField, slot } = setup();
		const first = slot();
		expect(first.disabled).toBe(false);
		otpField.disabled = true;
		expect(first.disabled).toBe(true);
	});
});
