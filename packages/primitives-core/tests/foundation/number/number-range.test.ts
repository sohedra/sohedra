// The range functions: a value limited to its bounds, placed in a range as a percentage, and that
// percentage clamped to 0–100.
import { describe, expect, it } from "vitest";

import { clamp, percentInRange, valueToPercent } from "../../../src/foundation/number/index.js";

describe("range", () => {
	it("clamps a value to its bounds", () => {
		expect(clamp(5, 0, 10)).toBe(5);
		expect(clamp(-1, 0, 10)).toBe(0);
		expect(clamp(11, 0, 10)).toBe(10);
		expect(clamp(Infinity)).toBe(Number.MAX_SAFE_INTEGER);
	});

	it("places a value in a range as a percentage", () => {
		expect(valueToPercent(30, 20, 40)).toBe(50);
		expect(valueToPercent(5, 5, 5)).toBeNaN();
	});

	it("clamps the percentage to 0–100, and gives 0 when the value can't be placed", () => {
		expect(percentInRange(150, 0, 100)).toBe(100);
		expect(percentInRange(-10, 0, 100)).toBe(0);
		expect(percentInRange(5, 5, 5)).toBe(0);
		expect(percentInRange(Number.NaN, 0, 100)).toBe(0);
	});
});
