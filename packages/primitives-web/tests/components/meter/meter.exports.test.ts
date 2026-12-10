// What the package entry and the meter entry export for Meter.
import { describe, expect, it } from "vitest";

import * as entry from "#lib/components/meter/index.js";
import * as library from "#lib/index.js";

describe("exports", () => {
	it("gives the same Meter parts from the library and the meter entry", () => {
		expect(library.Meter).toBe(entry.Meter);
		expect(Object.keys(entry).sort()).toEqual(["Meter"]);
		expect(Object.keys(entry.Meter).sort()).toEqual([
			"Indicator",
			"Label",
			"Root",
			"Track",
			"Value",
		]);
	});
});
