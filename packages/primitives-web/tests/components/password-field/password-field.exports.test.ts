// What the package entry and the password-field entry export for PasswordField, its data
// attributes, and the event a form-submit change carries.
import { describe, expect, expectTypeOf, it } from "vitest";

import * as entry from "#lib/components/password-field/index.js";
import type { PasswordFieldRootChangeEventDetails } from "#lib/components/password-field/index.js";
import * as library from "#lib/index.js";

const PARTS = ["Group", "Input", "Root", "Toggle", "ToggleIndicator"];

const FIELD_STATE_ATTRIBUTES = {
	disabled: "data-disabled",
	valid: "data-valid",
	invalid: "data-invalid",
	touched: "data-touched",
	dirty: "data-dirty",
	filled: "data-filled",
	focused: "data-focused",
};

describe("exports", () => {
	it("gives the same PasswordField parts from the library and the password-field entry", () => {
		expect(Object.keys(entry.PasswordField).sort()).toEqual(PARTS);
		for (const [part, component] of Object.entries(entry.PasswordField)) {
			expect(library.PasswordField).toHaveProperty(part, component);
		}
	});

	it("exports the data attributes with the right values", () => {
		expect(library.PasswordFieldGroupDataAttributes).toBe(entry.PasswordFieldGroupDataAttributes);
		expect({ ...entry.PasswordFieldGroupDataAttributes }).toEqual({
			revealed: "data-revealed",
			...FIELD_STATE_ATTRIBUTES,
		});
		expect(library.PasswordFieldInputDataAttributes).toBe(entry.PasswordFieldInputDataAttributes);
		expect({ ...entry.PasswordFieldInputDataAttributes }).toEqual({
			revealed: "data-revealed",
			...FIELD_STATE_ATTRIBUTES,
		});
		expect(library.PasswordFieldToggleDataAttributes).toBe(entry.PasswordFieldToggleDataAttributes);
		expect({ ...entry.PasswordFieldToggleDataAttributes }).toEqual({
			revealed: "data-revealed",
			disabled: "data-disabled",
		});
		expect(library.PasswordFieldToggleIndicatorDataAttributes).toBe(
			entry.PasswordFieldToggleIndicatorDataAttributes,
		);
		expect({ ...entry.PasswordFieldToggleIndicatorDataAttributes }).toEqual({
			revealed: "data-revealed",
			disabled: "data-disabled",
			startingStyle: "data-starting-style",
			endingStyle: "data-ending-style",
		});
	});

	it("types the event of a form-submit change as a submit event, and a reset's as an event", () => {
		type Details = PasswordFieldRootChangeEventDetails;
		expectTypeOf<
			Extract<Details, { reason: "form-submit" }>["event"]
		>().toEqualTypeOf<SubmitEvent>();
		expectTypeOf<
			Extract<Details, { reason: "form-reset" }>["event"]
		>().not.toEqualTypeOf<SubmitEvent>();
		expectTypeOf<Details["reason"]>().toEqualTypeOf<"none" | "form-submit" | "form-reset">();
	});
});
