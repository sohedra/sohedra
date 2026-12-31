// PreviewCard's rules as facts in and an outcome out: its instant type, when the Root's
// interactions run, which opening anchors to a point, and the line-box geometry of a wrapped
// trigger.
import { describe, expect, it } from "vitest";

import {
	anchorsHoverPoint,
	findLineIndex,
	getInlineRectCoords,
	getInlineReferenceRect,
	getLineBoxes,
	previewCardInstantType,
	previewCardInteractionsActive,
} from "../../../src/components/preview-card/preview-card-rules.js";
import { REASONS } from "../../../src/foundation/kernel/index.js";

// A link wrapping over two lines: the end of line one and the start of line two.
const rects = [
	{ left: 100, top: 0, right: 200, bottom: 20 },
	{ left: 0, top: 20, right: 60, bottom: 40 },
];

describe("previewCardInstantType", () => {
	it("is the stored type when a card shows it, else none", () => {
		expect(previewCardInstantType("focus")).toBe("focus");
		expect(previewCardInstantType("dismiss")).toBe("dismiss");
		expect(previewCardInstantType("click")).toBe(undefined);
		expect(previewCardInstantType(undefined)).toBe(undefined);
	});
});

describe("previewCardInteractionsActive", () => {
	it("runs while open or mounted, and always with a handle", () => {
		expect(previewCardInteractionsActive(true, false, false)).toBe(true);
		expect(previewCardInteractionsActive(false, true, false)).toBe(true);
		expect(previewCardInteractionsActive(false, false, true)).toBe(true);
		expect(previewCardInteractionsActive(false, false, false)).toBe(false);
	});
});

describe("anchorsHoverPoint", () => {
	it("anchors a hover opening from a trigger to its point, unless the card holds one of it", () => {
		const point = { x: 1, y: 1, element: "a" };
		expect(anchorsHoverPoint(REASONS.triggerHover, point, "a", undefined)).toBe(true);
		expect(anchorsHoverPoint(REASONS.triggerHover, point, "a", "a")).toBe(false);
		expect(anchorsHoverPoint(REASONS.triggerFocus, point, "a", undefined)).toBe(false);
		expect(anchorsHoverPoint(REASONS.triggerHover, undefined, "a", undefined)).toBe(false);
		expect(anchorsHoverPoint(REASONS.triggerHover, point, undefined, undefined)).toBe(false);
	});
});

describe("getLineBoxes", () => {
	it("merges rects on one line, and keeps the whole box", () => {
		const { lines, fallback } = getLineBoxes([
			{ left: 0, top: 20, right: 30, bottom: 40 },
			{ left: 30, top: 21, right: 60, bottom: 39 },
			{ left: 100, top: 0, right: 200, bottom: 20 },
		]);
		expect(lines).toEqual([
			{ left: 100, top: 0, right: 200, bottom: 20 },
			{ left: 0, top: 20, right: 60, bottom: 40 },
		]);
		expect(fallback).toEqual({ left: 0, top: 0, right: 200, bottom: 40 });
	});
});

describe("findLineIndex", () => {
	it("finds the line under a point, with 2px to spare, or -1", () => {
		expect(findLineIndex(rects, 150, 10)).toBe(0);
		expect(findLineIndex(rects, 61, 30)).toBe(1);
		expect(findLineIndex(rects, 80, 10)).toBe(-1);
	});
});

describe("the inline rect", () => {
	it("keeps no coordinates for a trigger on one line", () => {
		expect(getInlineRectCoords("a", rects.slice(0, 1), 150, 10)).toBe(undefined);
	});

	it("records the hovered line", () => {
		expect(getInlineRectCoords("a", rects, 30, 30)).toEqual({
			x: 30,
			y: 30,
			lineIndex: 1,
			element: "a",
		});
	});

	it("anchors to the captured line", () => {
		expect(getInlineReferenceRect(rects, "bottom", { x: 30, y: 30, lineIndex: 1 })).toEqual({
			x: 0,
			y: 20,
			width: 60,
			height: 20,
		});
	});

	it("anchors to the first line on top and the last on bottom without a point", () => {
		expect(getInlineReferenceRect(rects, "top", undefined)).toEqual({
			x: 100,
			y: 0,
			width: 100,
			height: 40,
		});
		expect(getInlineReferenceRect(rects, "bottom", undefined)).toEqual({
			x: 0,
			y: 0,
			width: 60,
			height: 40,
		});
	});

	it("uses the whole box for two disjoint lines when the point is between them", () => {
		expect(getInlineReferenceRect(rects, "bottom", { x: 80, y: 20 })).toEqual({
			x: 0,
			y: 0,
			width: 200,
			height: 40,
		});
	});

	it("anchors to the outermost lines on the left and the right", () => {
		const three = [
			{ left: 50, top: 0, right: 200, bottom: 20 },
			{ left: 0, top: 20, right: 200, bottom: 40 },
			{ left: 0, top: 40, right: 80, bottom: 60 },
		];
		expect(getInlineReferenceRect(three, "left", undefined)).toEqual({
			x: 0,
			y: 20,
			width: 200,
			height: 40,
		});
		expect(getInlineReferenceRect(three, "right", undefined)).toEqual({
			x: 0,
			y: 0,
			width: 200,
			height: 40,
		});
	});

	it("returns null for a single line", () => {
		expect(getInlineReferenceRect(rects.slice(0, 1), "bottom", undefined)).toBe(null);
	});
});
