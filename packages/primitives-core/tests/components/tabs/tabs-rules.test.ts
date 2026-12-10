// The direction a tab selection moves in: from where the tabs sit, or from their values when a
// tab isn't placed yet.
import { describe, expect, it } from "vitest";

import { getActivationDirection } from "../../../src/components/tabs/tabs-rules.js";

const at = (left: number, top = 0) => ({ left, top });

describe("getActivationDirection", () => {
	it("compares left edges horizontally and top edges vertically", () => {
		expect(getActivationDirection(0, 1, "horizontal", at(0), at(100))).toBe("right");
		expect(getActivationDirection(1, 0, "horizontal", at(100), at(0))).toBe("left");
		expect(getActivationDirection(0, 1, "vertical", at(0, 0), at(0, 40))).toBe("down");
		expect(getActivationDirection(1, 0, "vertical", at(0, 40), at(0, 0))).toBe("up");
		expect(getActivationDirection(0, 1, "horizontal", at(10), at(10))).toBe("none");
	});

	it("is none without a previous or a next value", () => {
		expect(getActivationDirection(null, 1, "horizontal", null, at(0))).toBe("none");
		expect(getActivationDirection(1, null, "horizontal", at(0), null)).toBe("none");
	});

	it("falls back to comparing numbers or strings of one type when a tab isn't placed", () => {
		expect(getActivationDirection(1, 3, "horizontal", at(0), null)).toBe("right");
		expect(getActivationDirection("b", "a", "vertical", null, at(0))).toBe("up");
		expect(getActivationDirection(1, "2", "horizontal", at(0), null)).toBe("none");
		expect(getActivationDirection(1, 2, "horizontal", null, null)).toBe("none");
	});
});
