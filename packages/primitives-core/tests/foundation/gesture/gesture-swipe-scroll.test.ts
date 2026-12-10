// The scroll-edge rules of a swipe: a touch over scrolling content swipes only from the edge it
// moves away from.
import { describe, expect, it } from "vitest";

import {
	canSwipeFromScrollEdge,
	canSwipeFromScrollEdgeOnMove,
	isAtSwipeStartEdge,
} from "../../../src/foundation/gesture/index.js";

describe("scroll edges", () => {
	const top = { offset: 0, max: 300 };
	const middle = { offset: 100, max: 300 };
	const bottom = { offset: 300, max: 300 };

	it("starts a swipe down from the top and a swipe up from the bottom", () => {
		expect(isAtSwipeStartEdge(top, "vertical", "down")).toBe(true);
		expect(isAtSwipeStartEdge(middle, "vertical", "down")).toBe(false);
		expect(isAtSwipeStartEdge(bottom, "vertical", "up")).toBe(true);
		expect(isAtSwipeStartEdge({ offset: 0, max: 50 }, "horizontal", "right")).toBe(true);
	});

	it("swipes from a move towards dismissal at the edge only", () => {
		expect(canSwipeFromScrollEdgeOnMove(top, "vertical", "down", 5)).toBe(true);
		expect(canSwipeFromScrollEdgeOnMove(top, "vertical", "down", -5)).toBe(false);
		expect(canSwipeFromScrollEdgeOnMove(middle, "vertical", "down", 5)).toBe(false);
	});

	it("lets a pending touch start at the scroll edge it moves away from", () => {
		const none = { offset: 0, max: 0 };
		expect(canSwipeFromScrollEdge(["down"], { x: 0, y: 5 }, top, none)).toBe(true);
		expect(canSwipeFromScrollEdge(["down"], { x: 0, y: 5 }, middle, none)).toBe(false);
		expect(canSwipeFromScrollEdge(["down", "up"], { x: 0, y: -5 }, bottom, none)).toBe(true);
		expect(canSwipeFromScrollEdge(["down"], { x: 5, y: 0 }, top, none)).toBe(null);
	});
});

describe("horizontal scroll edges", () => {
	const start = { offset: 0, max: 200 };
	const end = { offset: 200, max: 200 };

	it("swipes right from the left edge and left from the right edge", () => {
		expect(canSwipeFromScrollEdgeOnMove(start, "horizontal", "right", 5)).toBe(true);
		expect(canSwipeFromScrollEdgeOnMove(end, "horizontal", "right", 5)).toBe(false);
		expect(canSwipeFromScrollEdgeOnMove(end, "horizontal", "left", -5)).toBe(true);
		expect(canSwipeFromScrollEdgeOnMove(start, "horizontal", "left", -5)).toBe(false);
	});

	it("lets a pending touch start on the horizontal axis only when it moves along it", () => {
		const none = { offset: 0, max: 0 };
		expect(canSwipeFromScrollEdge(["left"], { x: -5, y: 0 }, none, end)).toBe(true);
		expect(canSwipeFromScrollEdge(["left"], { x: -5, y: 0 }, none, start)).toBe(false);
		expect(canSwipeFromScrollEdge(["left"], { x: 0, y: 5 }, none, end)).toBe(null);
	});
});
