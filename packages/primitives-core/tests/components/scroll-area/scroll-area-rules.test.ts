// The pure decisions of ScrollArea: edge thresholds, scroll offsets, the geometry of a measurement,
// and the scroll a thumb drag, a track press and a wheel ask for.
import { describe, expect, it } from "vitest";

import {
	computeScrollGeometry,
	getThumbDragScroll,
	getTrackPressScroll,
	getWheelScroll,
	normalizeOverflowEdgeThreshold,
	normalizeScrollOffset,
} from "../../../src/components/scroll-area/scroll-area-rules.js";
import type { ScrollAreaMetrics } from "../../../src/components/scroll-area/scroll-area-types.js";

const NO_THRESHOLD = normalizeOverflowEdgeThreshold(undefined);
const ZERO = { width: 0, height: 0 };

function metrics(overrides: Partial<ScrollAreaMetrics> = {}): ScrollAreaMetrics {
	return {
		scrollHeight: 400,
		scrollWidth: 400,
		clientHeight: 100,
		clientWidth: 100,
		scrollTop: 0,
		scrollLeft: 0,
		rtl: false,
		scrollbarY: { crossSize: 10, trackSize: 100, padding: 0 },
		scrollbarX: { crossSize: 10, trackSize: 100, padding: 0 },
		thumbYMargin: 0,
		thumbXMargin: 0,
		...overrides,
	};
}

describe("normalizeOverflowEdgeThreshold", () => {
	it("spreads a number to every edge and clamps negatives to 0", () => {
		expect(normalizeOverflowEdgeThreshold(5)).toEqual({ xStart: 5, xEnd: 5, yStart: 5, yEnd: 5 });
		expect(normalizeOverflowEdgeThreshold({ xStart: -3, yEnd: 2 })).toEqual({
			xStart: 0,
			xEnd: 0,
			yStart: 0,
			yEnd: 2,
		});
	});
});

describe("normalizeScrollOffset", () => {
	it("snaps offsets within a pixel of an edge to the edge", () => {
		expect(normalizeScrollOffset(0.6, 100)).toBe(0);
		expect(normalizeScrollOffset(99.4, 100)).toBe(100);
		expect(normalizeScrollOffset(50, 100)).toBe(50);
		expect(normalizeScrollOffset(-5, 100)).toBe(0);
		// Where offsets are whole, one from the edge is one away from it.
		expect(normalizeScrollOffset(1, 100, 0)).toBe(1);
		expect(normalizeScrollOffset(99, 100, 0)).toBe(99);
		expect(normalizeScrollOffset(5, 0)).toBe(0);
	});
});

describe("computeScrollGeometry", () => {
	it("returns null while the viewport has no size", () => {
		expect(computeScrollGeometry(metrics({ scrollHeight: 0 }), NO_THRESHOLD, ZERO)).toBeNull();
	});

	it("sizes the thumbs by the visible ratio, leaving room for an unsized corner", () => {
		const geometry = computeScrollGeometry(metrics(), NO_THRESHOLD, ZERO)!;
		// (100 - 10 corner) * 100 / 400
		expect(geometry.thumbSize).toEqual({ width: 22.5, height: 22.5 });
		expect(geometry.cornerSize).toEqual({ width: 10, height: 10 });
		expect(geometry.hidden).toEqual({ x: false, y: false, corner: false });
	});

	it("keeps the minimum thumb size", () => {
		const geometry = computeScrollGeometry(metrics({ scrollHeight: 100_000 }), NO_THRESHOLD, ZERO)!;
		expect(geometry.thumbSize.height).toBe(16);
	});

	it("reports the overflow edges and their distances", () => {
		const geometry = computeScrollGeometry(
			metrics({ scrollTop: 100, scrollLeft: 0 }),
			NO_THRESHOLD,
			{ width: 10, height: 10 },
		)!;
		expect(geometry.overflowEdges).toEqual({
			xStart: false,
			xEnd: true,
			yStart: true,
			yEnd: true,
		});
		expect(geometry.overflowOffsets).toEqual([0, 300, 100, 200]);
	});

	it("applies the thresholds", () => {
		const geometry = computeScrollGeometry(
			metrics({ scrollTop: 10 }),
			normalizeOverflowEdgeThreshold({ yStart: 20 }),
			ZERO,
		)!;
		expect(geometry.overflowEdges.yStart).toBe(false);
	});

	it("measures a right-to-left horizontal scroll from the inline start", () => {
		const geometry = computeScrollGeometry(metrics({ scrollLeft: -300, rtl: true }), NO_THRESHOLD, {
			width: 10,
			height: 10,
		})!;
		expect(geometry.overflowOffsets.slice(0, 2)).toEqual([300, 0]);
		expect(geometry.overflowEdges.xStart).toBe(true);
		expect(geometry.overflowEdges.xEnd).toBe(false);
		expect(geometry.thumbX?.offset).toBeCloseTo(100 - 25);
	});

	it("shrinks and pins the thumb while overscrolling", () => {
		const top = computeScrollGeometry(metrics({ scrollTop: -40 }), NO_THRESHOLD, {
			width: 10,
			height: 10,
		})!;
		expect(top.thumbY?.offset).toBe(0);
		expect(top.thumbY?.overscrollSize).toBeLessThan(25);

		const bottom = computeScrollGeometry(metrics({ scrollTop: 340 }), NO_THRESHOLD, {
			width: 10,
			height: 10,
		})!;
		const size = bottom.thumbY!.overscrollSize!;
		expect(bottom.thumbY!.offset + size).toBeCloseTo(100);
	});

	it("hides an axis without overflow and the corner with it", () => {
		const geometry = computeScrollGeometry(metrics({ scrollWidth: 100 }), NO_THRESHOLD, ZERO)!;
		expect(geometry.hidden).toEqual({ x: true, y: false, corner: true });
		expect(geometry.cornerSize).toEqual(ZERO);
		expect(geometry.overflowEdges.xEnd).toBe(false);
	});
});

const track = {
	trackSize: 100,
	thumbSize: 25,
	padding: 0,
	margin: 0,
	scrollableSize: 400,
	viewportSize: 100,
};

describe("getThumbDragScroll", () => {
	it("scrolls by the dragged share of the track", () => {
		expect(getThumbDragScroll(track, 0, 75)).toBe(300);
		expect(getThumbDragScroll(track, 30, 25)).toBe(130);
	});

	it("doesn't move when the thumb fills the track", () => {
		expect(getThumbDragScroll({ ...track, thumbSize: 120 }, 30, 25)).toBe(30);
	});
});

describe("getTrackPressScroll", () => {
	it("centres the thumb on the press", () => {
		expect(getTrackPressScroll(track, 100 - 12.5, false)).toBe(300);
		expect(getTrackPressScroll(track, 12.5, false)).toBe(0);
	});

	it("scrolls into the negative range on a right-to-left horizontal track", () => {
		expect(getTrackPressScroll(track, 12.5, true)).toBe(-300);
	});

	it("does nothing when the thumb fills the track", () => {
		expect(getTrackPressScroll({ ...track, thumbSize: 100 }, 50, false)).toBeNull();
	});
});

describe("getWheelScroll", () => {
	it("clamps to the range and lets an edge chain", () => {
		expect(getWheelScroll(0, 50, 300, false)).toBe(50);
		expect(getWheelScroll(280, 50, 300, false)).toBe(300);
		expect(getWheelScroll(300, 50, 300, false)).toBeNull();
		expect(getWheelScroll(0, -50, 300, false)).toBeNull();
		expect(getWheelScroll(10, 0, 300, false)).toBeNull();
	});

	it("uses the negative range right to left", () => {
		expect(getWheelScroll(0, 50, 300, true)).toBeNull();
		expect(getWheelScroll(0, -50, 300, true)).toBe(-50);
		expect(getWheelScroll(-280, -50, 300, true)).toBe(-300);
	});
});
