// Drawer's rules as tables of facts and outcomes: the release of a swipe, the snap point math, the
// swipe area's movement and release, and which gesture a touch move belongs to.
import { describe, expect, it } from "vitest";

import {
	arbitrateTouchAxis,
	closestSnapPointIndex,
	decideDrawerRelease,
	decideTouchMove,
	type DrawerReleaseInput,
	type DrawerTouchMoveInput,
	getBaseSwipeThreshold,
	getSnapPointRange,
	getSnapPointSwipeMovement,
	getSwipeReleaseStrength,
	resolveActiveSnapPoint,
	resolveClosedOffset,
	resolveSnapPoints,
	snapPointOffsetProgress,
	swipeAreaMovement,
	swipeAreaOpens,
	swipeOpenThreshold,
} from "../../../src/components/drawer/index.js";

const SNAP_POINTS = resolveSnapPoints(["100px", "300px", 1], {
	viewportHeight: 600,
	popupHeight: 600,
	rootFontSize: 16,
});

function facts(overrides: Partial<DrawerReleaseInput>): DrawerReleaseInput {
	return {
		direction: "down",
		deltaX: 0,
		deltaY: 0,
		velocityX: 0,
		velocityY: 0,
		releaseVelocityX: 0,
		releaseVelocityY: 0,
		swipeDirection: "down",
		popupSize: 200,
		hasSnapPoints: false,
		popupHeight: 200,
		snapPoints: [],
		activeSnapPointOffset: null,
		snapToSequentialPoints: false,
		...overrides,
	};
}

const snapFacts = (overrides: Partial<DrawerReleaseInput>) =>
	facts({
		hasSnapPoints: true,
		popupHeight: 600,
		popupSize: 600,
		snapPoints: SNAP_POINTS,
		...overrides,
	});

describe("decideDrawerRelease", () => {
	it("uses a size-based threshold: half the popup, at least 10px", () => {
		expect(getBaseSwipeThreshold(200)).toBe(100);
		expect(getBaseSwipeThreshold(4)).toBe(10);
		expect(decideDrawerRelease(facts({ deltaY: 90 }))).toEqual({ type: "settle" });
		expect(decideDrawerRelease(facts({ deltaY: 120 }))).toEqual({
			type: "close",
			direction: "down",
		});
	});

	it("dismisses a fast swipe short of the threshold, never one that moved back", () => {
		expect(decideDrawerRelease(facts({ deltaY: 30, velocityY: 0.6 }))).toEqual({
			type: "close",
			direction: "down",
		});
		expect(decideDrawerRelease(facts({ deltaY: -30, velocityY: -2 }))).toEqual({
			type: "settle",
		});
		expect(decideDrawerRelease(facts({ direction: undefined }))).toEqual({ type: "default" });
	});

	it("keeps the drawer open on low-velocity swipes near a snap point", () => {
		expect(decideDrawerRelease(snapFacts({ activeSnapPointOffset: 500, deltaY: 20 }))).toEqual({
			type: "snap",
			point: SNAP_POINTS[0],
		});
	});

	it("dismisses when a slow snap-point drag ends closer to closed", () => {
		expect(decideDrawerRelease(snapFacts({ activeSnapPointOffset: 500, deltaY: 60 }))).toEqual({
			type: "close-from-snap",
		});
	});

	it("skips snap points on a fast flick and dismisses a fast downward one", () => {
		// A fast downward flick dismisses (falling back to the point it lands nearest); a fast
		// upward one skips the middle point.
		expect(
			decideDrawerRelease(snapFacts({ activeSnapPointOffset: 0, deltaY: 40, releaseVelocityY: 1 })),
		).toEqual({ type: "close-from-snap" });
		expect(
			decideDrawerRelease(
				snapFacts({ activeSnapPointOffset: 500, deltaY: -40, releaseVelocityY: -1.5 }),
			),
		).toEqual({ type: "snap", point: SNAP_POINTS[2] });
	});

	it("ignores a release velocity against the drag (a touch reversal)", () => {
		expect(
			decideDrawerRelease(
				snapFacts({ activeSnapPointOffset: 300, deltaY: 40, releaseVelocityY: -2, velocityY: 0 }),
			),
		).toEqual({ type: "snap", point: SNAP_POINTS[1] });
	});

	describe("sequential snap points", () => {
		it("chooses the nearest sequential snap point on a slow drag", () => {
			expect(
				decideDrawerRelease(
					snapFacts({ snapToSequentialPoints: true, activeSnapPointOffset: 0, deltaY: 250 }),
				),
			).toEqual({ type: "snap", point: SNAP_POINTS[1] });
		});

		it("advances one snap point toward dismissal on a fast drag", () => {
			expect(
				decideDrawerRelease(
					snapFacts({
						snapToSequentialPoints: true,
						activeSnapPointOffset: 0,
						deltaY: 40,
						releaseVelocityY: 2,
					}),
				),
			).toEqual({ type: "snap", point: SNAP_POINTS[1] });
		});

		it("dismisses past the final sequential snap point", () => {
			expect(
				decideDrawerRelease(
					snapFacts({
						snapToSequentialPoints: true,
						activeSnapPointOffset: 500,
						deltaY: 30,
						releaseVelocityY: 2,
					}),
				),
			).toEqual({ type: "close-from-snap" });
		});
	});

	it("settles a gesture that set out in no direction on the snap point it would close from", () => {
		// Closer to closed, but a mostly sideways flick never dismisses.
		expect(
			decideDrawerRelease(
				snapFacts({ direction: undefined, activeSnapPointOffset: 500, deltaY: 60 }),
			),
		).toEqual({ type: "snap", point: SNAP_POINTS[0] });
		expect(
			decideDrawerRelease(
				snapFacts({
					direction: undefined,
					snapToSequentialPoints: true,
					activeSnapPointOffset: 500,
					deltaY: 30,
					releaseVelocityY: 2,
				}),
			),
		).toEqual({ type: "snap", point: SNAP_POINTS[0] });
	});

	it("leaves horizontal drawers with snap points to the gesture", () => {
		expect(decideDrawerRelease(snapFacts({ swipeDirection: "right" }))).toEqual({
			type: "default",
		});
	});
});

describe("getSwipeReleaseStrength", () => {
	const gesture = {
		direction: "down" as const,
		deltaX: 0,
		deltaY: 100,
		velocityX: 0,
		velocityY: 0,
		releaseVelocityX: 0,
		releaseVelocityY: 0,
	};

	it("finishes a fast release sooner, within 0.1 and 1", () => {
		expect(getSwipeReleaseStrength("down", 200, 0, { ...gesture, releaseVelocityY: 4 })).toBe(0.1);
		const slow = getSwipeReleaseStrength("down", 200, 0, { ...gesture, releaseVelocityY: 0.3 })!;
		expect(slow).toBeGreaterThan(0.1);
		expect(slow).toBeLessThanOrEqual(1);
	});

	it("is the full duration for a slow release or none left to travel", () => {
		expect(getSwipeReleaseStrength("down", 200, 0, gesture)).toBe(null);
		expect(getSwipeReleaseStrength("down", 200, 150, { ...gesture, releaseVelocityY: 2 })).toBe(
			null,
		);
		expect(getSwipeReleaseStrength("down", 0, 0, gesture)).toBe(null);
	});
});

describe("getSnapPointSwipeMovement", () => {
	it("returns the raw movement when the drag does not overshoot the open edge", () => {
		expect(getSnapPointSwipeMovement(100, -50)).toBe(-50);
		expect(getSnapPointSwipeMovement(0, 20)).toBe(20);
	});

	it("returns the raw movement at the open edge (nextOffset === 0)", () => {
		expect(getSnapPointSwipeMovement(100, -100)).toBe(-100);
	});

	it("damps the movement with a square root once the drag overshoots the open edge", () => {
		expect(getSnapPointSwipeMovement(0, -150)).toBeCloseTo(-Math.sqrt(150));
		expect(getSnapPointSwipeMovement(100, -250)).toBeCloseTo(-Math.sqrt(150) - 100);
	});
});

describe("closestSnapPointIndex", () => {
	it("returns the closest value and keeps the first value on ties", () => {
		expect(closestSnapPointIndex([100, 200, 300], 240)).toBe(1);
		expect(closestSnapPointIndex([100, 200], 150)).toBe(0);
	});

	it("returns -1 when there are no values", () => {
		expect(closestSnapPointIndex([], 100)).toBe(-1);
	});
});

describe("Drawer snap point composition", () => {
	const measurements = { viewportHeight: 400, popupHeight: 300, rootFontSize: 16 };

	it("resolves supported units, filters invalid values, clamps heights, and keeps the last duplicate", () => {
		const resolved = resolveSnapPoints(
			[Number.NaN, "invalid", "invalidpx", "invalidrem", -1, "2rem", "100px", 200, 200.5, 800],
			{ ...measurements, rootFontSize: 20 },
		);
		expect(resolved).toEqual([
			{ value: -1, height: 0, offset: 300 },
			{ value: "2rem", height: 40, offset: 260 },
			{ value: "100px", height: 100, offset: 200 },
			{ value: 200.5, height: 200.5, offset: 99.5 },
			{ value: 800, height: 300, offset: 0 },
		]);
		expect(
			resolveActiveSnapPoint(200, resolved, { ...measurements, rootFontSize: 20 })?.offset,
		).toBe(99.5);
	});

	it("compares a height only with the later snap points that were kept", () => {
		expect(resolveSnapPoints([102, "101px", "100px"], measurements)).toEqual([
			{ value: 102, height: 102, offset: 198 },
			{ value: "100px", height: 100, offset: 200 },
		]);
	});

	it("uses fractional and pixel snap points and resolves null or invalid active values as closed", () => {
		const resolved = resolveSnapPoints([0.5, 200, "2rem"], measurements);
		expect(resolveActiveSnapPoint(200, resolved, measurements)?.offset).toBe(100);
		expect(resolveActiveSnapPoint(null, resolved, measurements)).toBeUndefined();
		expect(resolveActiveSnapPoint("invalid", resolved, measurements)).toBeUndefined();
	});

	it("produces no resolved snap point when the list is empty", () => {
		expect(resolveSnapPoints([], measurements)).toEqual([]);
		expect(resolveActiveSnapPoint("100px", [], measurements)).toBeUndefined();
	});

	it("resolves a single snap point without a deduplication pass", () => {
		const resolved = resolveSnapPoints(["100px"], measurements);
		expect(resolved).toEqual([{ value: "100px", height: 100, offset: 200 }]);
		expect(resolveActiveSnapPoint("100px", resolved, measurements)?.offset).toBe(200);
	});

	it("resolves nothing until the viewport and the popup are measured", () => {
		expect(resolveSnapPoints(["100px"], { ...measurements, popupHeight: 0 })).toEqual([]);
		expect(resolveSnapPoints(["100px"], { ...measurements, viewportHeight: 0 })).toEqual([]);
	});

	it("measures a backdrop's progress between the two lowest snap points", () => {
		const resolved = resolveSnapPoints(["100px", "300px", 1], {
			viewportHeight: 600,
			popupHeight: 600,
			rootFontSize: 16,
		});
		const range = getSnapPointRange(resolved, true)!;
		expect(range).toEqual({ minOffset: 0, range: 300 });
		expect(snapPointOffsetProgress(range, 150)).toBe(0.5);
		expect(snapPointOffsetProgress(range, 900)).toBe(1);
		expect(getSnapPointRange(resolved, false)).toBe(null);
	});
});

describe("swipeAreaMovement", () => {
	it("draws what is left of the closed offset, towards the dismiss direction", () => {
		expect(swipeAreaMovement("up", 0, -50, 200)).toEqual({
			x: 0,
			y: 150,
			openProgress: 0.25,
			backdropProgress: 0.75,
		});
		expect(swipeAreaMovement("right", 100, 0, 200)).toMatchObject({ x: -100, y: 0 });
	});

	it("damps a drag past fully open and ignores one the other way", () => {
		expect(swipeAreaMovement("up", 0, -216, 200).y).toBeCloseTo(-4);
		expect(swipeAreaMovement("up", 0, 30, 200)).toMatchObject({ y: 200, openProgress: 0 });
	});
});

describe("resolveClosedOffset", () => {
	it("is the popup's size, or the part its resting transform already hides", () => {
		expect(resolveClosedOffset(200, 0)).toBe(200);
		expect(resolveClosedOffset(200, 80)).toBe(80);
		expect(resolveClosedOffset(200, 500)).toBe(200);
		expect(resolveClosedOffset(null, 0)).toBe(null);
	});
});

describe("swipeAreaOpens", () => {
	const release = {
		openDirection: "up" as const,
		direction: "up" as const,
		deltaX: 0,
		deltaY: -50,
		releaseVelocityX: 0,
		releaseVelocityY: 0,
		threshold: swipeOpenThreshold(200),
		disabled: false,
	};

	it("opens past half the popup or on a flick towards it", () => {
		expect(swipeOpenThreshold(null)).toBe(40);
		expect(swipeAreaOpens(release)).toBe(false);
		expect(swipeAreaOpens({ ...release, deltaY: -100 })).toBe(true);
		expect(swipeAreaOpens({ ...release, releaseVelocityY: -0.2 })).toBe(true);
	});

	it("doesn't open in another direction or while disabled", () => {
		expect(swipeAreaOpens({ ...release, deltaY: -100, direction: "left" })).toBe(false);
		expect(swipeAreaOpens({ ...release, deltaY: -100, disabled: true })).toBe(false);
	});
});

describe("arbitrateTouchAxis", () => {
	const state = {
		start: { x: 0, y: 0 },
		hasCrossAxisGestureTarget: true,
		allowSwipe: null,
		preserveNativeCrossAxisScroll: false,
		drawerAxisAttributed: false,
	};

	it("leaves a move alone until an axis passes the slop", () => {
		expect(arbitrateTouchAxis(state, { x: 3, y: 3 }, true, true).yieldMove).toBe(true);
	});

	it("gives the gesture to the cross axis or to the drawer once, for good", () => {
		const cross = arbitrateTouchAxis(state, { x: 12, y: 2 }, true, true);
		expect(cross).toEqual({
			yieldMove: true,
			state: { ...state, preserveNativeCrossAxisScroll: true },
		});
		const drawer = arbitrateTouchAxis(state, { x: 2, y: 8 }, true, true);
		expect(drawer).toEqual({ yieldMove: false, state: { ...state, drawerAxisAttributed: true } });
		expect(arbitrateTouchAxis(drawer.state, { x: 40, y: 8 }, true, true).yieldMove).toBe(false);
	});

	it("treats a move the browser can't cancel as a native scroll", () => {
		expect(arbitrateTouchAxis(state, { x: 0, y: 20 }, false, true).state).toMatchObject({
			preserveNativeCrossAxisScroll: true,
		});
	});

	it("never yields without a cross-axis target", () => {
		expect(
			arbitrateTouchAxis({ ...state, hasCrossAxisGestureTarget: false }, { x: 1, y: 1 }, true, true)
				.yieldMove,
		).toBe(false);
	});
});

describe("decideTouchMove", () => {
	const state = {
		start: { x: 0, y: 0 },
		last: { x: 0, y: 0 },
		hasCrossAxisGestureTarget: false,
		allowSwipe: null,
		preserveNativeCrossAxisScroll: false,
		drawerAxisAttributed: false,
	};
	const facts = (overrides: Partial<DrawerTouchMoveInput> = {}): DrawerTouchMoveInput => ({
		point: { x: 0, y: 10 },
		touchCount: 1,
		cancelable: true,
		passThrough: false,
		axis: "vertical",
		direction: "down",
		scroll: null,
		...overrides,
	});
	const NOTHING = { claim: false, preventDefault: false, feed: false };

	it("claims and feeds a move with no scroll container", () => {
		expect(decideTouchMove(state, facts())).toEqual({
			state: { ...state, last: { x: 0, y: 10 } },
			claim: true,
			preventDefault: true,
			feed: true,
		});
		// A move the browser can't cancel is still claimed and fed.
		expect(decideTouchMove(state, facts({ cancelable: false }))).toMatchObject({
			claim: true,
			preventDefault: false,
			feed: true,
		});
	});

	it("leaves pinch zoom, text selection and a nested drawer's moves alone", () => {
		expect(decideTouchMove(state, facts({ touchCount: 2 }))).toMatchObject(NOTHING);
		expect(decideTouchMove(state, facts({ passThrough: true }))).toMatchObject(NOTHING);
	});

	it("keeps the page from scrolling for content that doesn't overflow", () => {
		expect(decideTouchMove(state, facts({ scroll: { offset: 0, max: 0 } }))).toMatchObject({
			claim: true,
			preventDefault: true,
			feed: false,
		});
	});

	it("swipes from the scroll edge it moves away from, and keeps swiping once it does", () => {
		const top = { offset: 0, max: 80 };
		const first = decideTouchMove(state, facts({ scroll: top }));
		expect(first).toMatchObject({ claim: true, preventDefault: true, feed: true });
		expect(first.state.allowSwipe).toBe(true);
		// Moving back up still swipes: the gesture is the drawer's.
		expect(
			decideTouchMove(first.state, facts({ point: { x: 0, y: 4 }, scroll: top })),
		).toMatchObject({ claim: true, preventDefault: true, feed: true });
	});

	it("scrolls away from the edge, and swipes once the content is back at it", () => {
		const top = { offset: 0, max: 80 };
		const up = decideTouchMove(state, facts({ point: { x: 0, y: -10 }, scroll: top }));
		expect(up).toMatchObject(NOTHING);
		expect(up.state.allowSwipe).toBe(false);
		expect(decideTouchMove(up.state, facts({ point: { x: 0, y: 5 }, scroll: top }))).toMatchObject({
			claim: true,
			preventDefault: true,
			feed: true,
		});
	});

	it("doesn't take over a scroll from the middle of the content", () => {
		expect(decideTouchMove(state, facts({ scroll: { offset: 30, max: 80 } }))).toMatchObject(
			NOTHING,
		);
	});

	it("doesn't start a swipe from the edge on a move it can't cancel", () => {
		const result = decideTouchMove(
			state,
			facts({ cancelable: false, scroll: { offset: 0, max: 80 } }),
		);
		expect(result).toMatchObject(NOTHING);
		expect(result.state.allowSwipe).toBe(false);
	});

	it("yields while a cross-axis gesture can still win", () => {
		const cross = { ...state, hasCrossAxisGestureTarget: true };
		expect(decideTouchMove(cross, facts({ point: { x: 2, y: 3 } }))).toMatchObject(NOTHING);
	});

	it("records where the touch was for the next move", () => {
		expect(decideTouchMove(state, facts({ touchCount: 2 })).state.last).toEqual({ x: 0, y: 10 });
	});
});
