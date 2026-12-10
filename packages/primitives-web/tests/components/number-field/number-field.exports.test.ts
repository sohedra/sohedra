// What the package entry and the number-field entry export for NumberField, and its data attributes.
import { describe, expect, it } from "vitest";

import * as entry from "#lib/components/number-field/index.js";
import * as library from "#lib/index.js";

const PARTS = ["Decrement", "Group", "Increment", "Input", "Root", "ScrubArea", "ScrubAreaCursor"];

const DATA_ATTRIBUTES = [
	"NumberFieldRootDataAttributes",
	"NumberFieldGroupDataAttributes",
	"NumberFieldIncrementDataAttributes",
	"NumberFieldDecrementDataAttributes",
	"NumberFieldInputDataAttributes",
	"NumberFieldScrubAreaDataAttributes",
	"NumberFieldScrubAreaCursorDataAttributes",
] as const;

/** Every NumberField part shares the Root's data attributes. */
const SHARED_DATA_ATTRIBUTES = {
	scrubbing: "data-scrubbing",
	disabled: "data-disabled",
	readonly: "data-readonly",
	required: "data-required",
	valid: "data-valid",
	invalid: "data-invalid",
	touched: "data-touched",
	dirty: "data-dirty",
	filled: "data-filled",
	focused: "data-focused",
};

describe("exports", () => {
	it("gives the same NumberField parts from the library and the number-field entry", () => {
		expect(Object.keys(entry.NumberField).sort()).toEqual(PARTS);
		for (const part of PARTS) {
			expect(library.NumberField[part as keyof typeof library.NumberField]).toBe(
				entry.NumberField[part as keyof typeof entry.NumberField],
			);
		}
	});

	it.each(DATA_ATTRIBUTES)("exports %s with the attributes every part shares", (name) => {
		expect(library[name]).toBe(entry[name]);
		expect({ ...entry[name] }).toEqual(SHARED_DATA_ATTRIBUTES);
	});
});
