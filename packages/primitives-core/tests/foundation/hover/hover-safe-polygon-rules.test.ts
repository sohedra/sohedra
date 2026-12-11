// The safe polygon: a point in a quadrilateral, the step from one track and move to the next, and
// one hover-out's polygon on every side. `"close"` closes at once, `"stay"` doesn't, and
// `"close-soon"` closes unless another move comes.
import { describe, expect, it } from "vitest";

import {
	decideSafePolygon,
	isPointInQuadrilateral,
	startSafePolygon,
} from "../../../src/foundation/hover/hover-safe-polygon-rules.js";
import { SafePolygon } from "../../../src/foundation/hover/hover-safe-polygon.js";
import type { SafePolygonInput } from "../../../src/foundation/hover/hover-types.js";
import { box } from "../../kit/kit-geometry.js";

// Trigger at 100,100 (100×20); popup below it at 50,130 (200×100), a 10px gap.
const move = (clientX: number, clientY: number, overrides = {}): SafePolygonInput => ({
	clientX,
	clientY,
	isLeave: false,
	isOverPopup: false,
	isOverAnchor: false,
	leavingIntoPopup: false,
	hasOpenChild: false,
	measure: () => ({ anchor: box(100, 100, 100, 20), popup: box(50, 130, 200, 100) }),
	now: 0,
	...overrides,
});

/** A 100×100 trigger at the origin and a popup on `placement`, 20px away, with points to move to. */
function createPlacementScenario(placement: "top" | "bottom" | "left" | "right") {
	const anchorRect = box(0, 0, 100, 100);

	switch (placement) {
		case "top":
			return {
				anchorRect,
				popupRect: box(0, -120, 100, 100),
				leavePoint: [50, 0] as const,
				troughPoint: [50, -10] as const,
				outsidePoint: [50, 150] as const,
			};
		case "bottom":
			return {
				anchorRect,
				popupRect: box(0, 120, 100, 100),
				leavePoint: [50, 100] as const,
				troughPoint: [50, 110] as const,
				outsidePoint: [50, -50] as const,
			};
		case "left":
			return {
				anchorRect,
				popupRect: box(-120, 0, 100, 100),
				leavePoint: [0, 50] as const,
				troughPoint: [-10, 50] as const,
				outsidePoint: [150, 50] as const,
			};
		case "right":
			return {
				anchorRect,
				popupRect: box(120, 0, 100, 100),
				leavePoint: [100, 50] as const,
				troughPoint: [110, 50] as const,
				outsidePoint: [-50, 50] as const,
			};
	}
}

/** A pointer move over neither element. */
function createMouseMove(
	scenario: ReturnType<typeof createPlacementScenario>,
	clientX: number,
	clientY: number,
): SafePolygonInput {
	return {
		clientX,
		clientY,
		isLeave: false,
		isOverPopup: false,
		isOverAnchor: false,
		leavingIntoPopup: false,
		hasOpenChild: false,
		measure: () => ({ anchor: scenario.anchorRect, popup: scenario.popupRect }),
		now: 10,
	};
}

describe("isPointInQuadrilateral", () => {
	it("tests points against a quadrilateral", () => {
		expect(isPointInQuadrilateral(5, 5, 0, 0, 10, 0, 10, 10, 0, 10)).toBe(true);
		expect(isPointInQuadrilateral(15, 5, 0, 0, 10, 0, 10, 10, 0, 10)).toBe(false);
	});
});

describe("decideSafePolygon", () => {
	it("returns the next track and leaves the one it was given as it is", () => {
		const start = startSafePolygon("bottom", 150, 121, 0);
		const snapshot = { ...start };
		const first = decideSafePolygon(start, move(95, 128, { now: 1 }));
		expect(first.decision).toBe("close-soon");
		expect(start).toEqual(snapshot);
		expect(first.track).toMatchObject({ hasLanded: false, lastX: 95, lastY: 128, lastTime: 1 });

		const landed = decideSafePolygon(first.track, move(95, 140, { isOverPopup: true, now: 2 }));
		expect(landed.decision).toBe("stay");
		expect(landed.track.hasLanded).toBe(true);
		expect(first.track.hasLanded).toBe(false);
	});

	it("gives the same answer for the same track and move", () => {
		const track = startSafePolygon("bottom", 150, 121, 0);
		const input = move(95, 128, { now: 1 });
		expect(decideSafePolygon(track, input)).toEqual(decideSafePolygon(track, input));
	});

	it("closes a pointer that stops moving inside the triangle", () => {
		const start = startSafePolygon("bottom", 150, 121, 0);
		const first = decideSafePolygon(start, move(95, 128, { now: 1 }));
		// 1px in 100ms is slower than the threshold.
		const slow = decideSafePolygon(first.track, move(96, 128, { now: 101 }));
		expect(slow.decision).toBe("close");
	});
});

describe("SafePolygon", () => {
	it("stays open in the trough between trigger and popup", () => {
		const polygon = new SafePolygon("bottom", 150, 120, 0);
		expect(polygon.decide(move(150, 125, { now: 10 }))).toBe("stay");
	});

	it("closes when leaving away from the popup", () => {
		const polygon = new SafePolygon("bottom", 150, 100, 0);
		expect(polygon.decide(move(150, 90, { isLeave: true }))).toBe("close");
	});

	it("waits for the pointer inside the triangle, and stays once landed", () => {
		const polygon = new SafePolygon("bottom", 150, 121, 0);
		expect(polygon.decide(move(95, 128, { now: 1 }))).toBe("close-soon");
		expect(polygon.decide(move(95, 140, { isOverPopup: true, now: 2 }))).toBe("stay");
	});

	it("stays open while a nested child is open", () => {
		const polygon = new SafePolygon("bottom", 150, 121, 0);
		expect(polygon.decide(move(400, 400, { hasOpenChild: true }))).toBe("stay");
	});

	it.each(["top", "bottom", "left", "right"] as const)(
		"keeps open while moving through the trough on %s placement",
		(placement) => {
			const scenario = createPlacementScenario(placement);
			const polygon = new SafePolygon(placement, scenario.leavePoint[0], scenario.leavePoint[1], 0);

			const decision = polygon.decide(
				createMouseMove(scenario, scenario.troughPoint[0], scenario.troughPoint[1]),
			);

			expect(decision).toBe("stay");
		},
	);

	it.each([
		{
			placement: "right",
			anchor: box(0, 0, 100, 30),
			popup: box(120, 0, 100, 200),
			leave: [100, 15],
			inside: [110, 100],
			outside: [110, 115],
		},
		{
			placement: "bottom",
			anchor: box(0, 0, 30, 100),
			popup: box(0, 120, 200, 100),
			leave: [15, 100],
			inside: [100, 110],
			outside: [115, 110],
		},
	] as const)(
		"stays inside the diagonal polygon and closes just outside it on $placement placement",
		({ placement, anchor, popup, leave, inside, outside }) => {
			const at = (point: readonly [number, number]) =>
				move(point[0], point[1], { measure: () => ({ anchor, popup }), now: 10 });
			const polygon = new SafePolygon(placement, leave[0], leave[1], 0);

			// Both points are outside the rectangular trough: only the diagonal polygon holds the
			// first one.
			expect(polygon.decide(at(inside))).not.toBe("close");
			expect(polygon.decide(at(outside))).toBe("close");
		},
	);

	it.each(["top", "bottom", "left", "right"] as const)(
		"closes when moving away from corridor on %s placement",
		(placement) => {
			const scenario = createPlacementScenario(placement);
			const polygon = new SafePolygon(placement, scenario.leavePoint[0], scenario.leavePoint[1], 0);

			const decision = polygon.decide(
				createMouseMove(scenario, scenario.outsidePoint[0], scenario.outsidePoint[1]),
			);

			expect(decision).toBe("close");
		},
	);
});
