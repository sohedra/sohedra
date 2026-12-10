// NavigationMenu's rules: the activation direction between two triggers, and which keys open an item
// or move along the orientation.
import { describe, expect, it } from "vitest";

import {
	activationDirectionBetween,
	isOpenKey,
	isOrientationKey,
} from "../../../src/components/navigation-menu/index.js";

describe("pure rules", () => {
	it("measures the activation direction along the orientation", () => {
		const left = { x: 0, y: 0 };
		const right = { x: 50, y: 0 };
		const below = { x: 0, y: 50 };
		expect(activationDirectionBetween("horizontal", { previous: left, next: right })).toBe("right");
		expect(activationDirectionBetween("horizontal", { previous: right, next: left })).toBe("left");
		expect(activationDirectionBetween("vertical", { previous: left, next: below })).toBe("down");
		expect(activationDirectionBetween("vertical", { previous: below, next: left })).toBe("up");
		expect(activationDirectionBetween("horizontal", { previous: left, next: below })).toBe(
			undefined,
		);
	});

	it("opens with ArrowDown, or the inline-end arrow when vertical", () => {
		expect(isOpenKey("horizontal", "ArrowDown", false)).toBe(true);
		expect(isOpenKey("vertical", "ArrowRight", false)).toBe(true);
		expect(isOpenKey("vertical", "ArrowLeft", true)).toBe(true);
		expect(isOpenKey("vertical", "ArrowDown", false)).toBe(false);
		expect(isOrientationKey("vertical", "ArrowUp")).toBe(true);
		expect(isOrientationKey("horizontal", "ArrowUp")).toBe(false);
	});
});
