// The Field namespace: the same parts from the package entry and the field entry.

import { describe, expect, it } from "vitest";

import { Field } from "#lib/components/field/index.js";
import { Field as RootField } from "#lib/index.js";

describe("Field exports", () => {
	it("gives the same Field parts from the library and the field entry", () => {
		expect(RootField.Root).toBe(Field.Root);
		expect(RootField.Control).toBe(Field.Control);
		expect(Object.keys(Field).sort()).toEqual([
			"Control",
			"Description",
			"Error",
			"Item",
			"Label",
			"Root",
			"Validity",
		]);
	});
});
