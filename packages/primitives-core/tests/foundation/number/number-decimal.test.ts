// A number's decimal places and moving its decimal point: plain and exponent notation, integers,
// and shifts that binary multiplication would round.
import { describe, expect, it } from "vitest";

import { getDecimalPrecision } from "../../../src/foundation/number/index.js";
import { shiftDecimal } from "../../../src/foundation/number/number-decimal.js";

describe("getDecimalPrecision", () => {
	it.each([
		{ value: 0, places: 0 },
		{ value: 12, places: 0 },
		{ value: 1e21, places: 0 },
		{ value: 0.25, places: 2 },
		{ value: -1.125, places: 3 },
		{ value: 1e-8, places: 8 },
		{ value: 1.5e-7, places: 8 },
		{ value: 0.9500000000000001, places: 16 },
	])("counts $places places in $value", ({ value, places }) => {
		expect(getDecimalPrecision(value)).toBe(places);
	});
});

describe("shiftDecimal", () => {
	it("moves the decimal point through the number's text", () => {
		// 0.07 * 100 === 7.000000000000001 in binary floating point.
		expect(shiftDecimal(0.07, 2)).toBe(7);
		expect(shiftDecimal(1995, -2)).toBe(19.95);
		expect(shiftDecimal(1e-8, 8)).toBe(1);
	});

	it("returns the value itself for no shift", () => {
		expect(shiftDecimal(0.1, 0)).toBe(0.1);
	});
});
