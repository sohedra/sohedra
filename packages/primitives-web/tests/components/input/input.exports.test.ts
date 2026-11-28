// What the package entry and the input entry export for Input, and its data attributes.
import { describe, expect, it } from "vitest";

import * as entry from "#lib/components/input/index.js";
import * as library from "#lib/index.js";

describe("exports", () => {
	it("gives the same Input from the library and the input entry", () => {
		expect(library.Input).toBe(entry.Input);
		expect(library.InputDataAttributes).toBe(entry.InputDataAttributes);
		expect(Object.keys(entry).sort()).toEqual(["Input", "InputDataAttributes"]);
	});

	it("exports the original's Input data attributes", () => {
		expect(entry.InputDataAttributes).toEqual({
			disabled: "data-disabled",
			valid: "data-valid",
			invalid: "data-invalid",
			touched: "data-touched",
			dirty: "data-dirty",
			filled: "data-filled",
			focused: "data-focused",
		});
	});
});
