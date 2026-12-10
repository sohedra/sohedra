// What the package entry and the otp-field entry export for OTPField, and its data attributes.
import { describe, expect, it } from "vitest";

import * as entry from "#lib/components/otp-field/index.js";
import { Separator } from "#lib/components/separator/index.js";
import * as library from "#lib/index.js";

const PARTS = ["Input", "Root", "Separator"];

describe("exports", () => {
	it("gives the same OTPField parts from the library and the otp-field entry", () => {
		expect(Object.keys(entry.OTPField).sort()).toEqual(PARTS);
		for (const part of PARTS) {
			expect(library.OTPField[part as keyof typeof library.OTPField]).toBe(
				entry.OTPField[part as keyof typeof entry.OTPField],
			);
		}
		expect(entry.OTPField.Separator).toBe(Separator);
	});

	it("exports the data attributes with the right values", () => {
		expect(library.OTPFieldRootDataAttributes).toBe(entry.OTPFieldRootDataAttributes);
		expect({ ...entry.OTPFieldRootDataAttributes }).toEqual({
			complete: "data-complete",
			disabled: "data-disabled",
			readonly: "data-readonly",
			required: "data-required",
			valid: "data-valid",
			invalid: "data-invalid",
			touched: "data-touched",
			dirty: "data-dirty",
			filled: "data-filled",
			focused: "data-focused",
		});
		expect(library.OTPFieldInputDataAttributes).toBe(entry.OTPFieldInputDataAttributes);
		expect({ ...entry.OTPFieldInputDataAttributes }).toEqual({
			complete: "data-complete",
			filled: "data-filled",
			disabled: "data-disabled",
			readonly: "data-readonly",
			required: "data-required",
			valid: "data-valid",
			invalid: "data-invalid",
			touched: "data-touched",
			dirty: "data-dirty",
			focused: "data-focused",
		});
		expect(library.OTPFieldSeparatorDataAttributes).toBe(entry.OTPFieldSeparatorDataAttributes);
		expect({ ...entry.OTPFieldSeparatorDataAttributes }).toEqual({
			orientation: "data-orientation",
		});
	});
});
