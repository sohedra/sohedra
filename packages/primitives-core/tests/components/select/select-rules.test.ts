// Select's rules as measures in and an outcome out: what a trigger press asks for, what Select.Value
// shows, a scroller's edges and where a scroll arrow scrolls, item-aligned placement and how a
// pinned popup grows, and the item indicator's state.
import { describe, expect, it } from "vitest";

import {
	getMaxScrollOffset,
	getScrollArrowTarget,
	type ItemAlignmentMeasures,
	itemIndicatorState,
	normalizeScrollOffset,
	planItemAlignment,
	planScrollGrowth,
	resolveValueDisplay,
	SCROLL_EDGE_TOLERANCE_PX,
	scrollArrowVisibility,
	selectPressOpen,
	settleItemAlignment,
} from "../../../src/components/select/index.js";
import { hasNullItemLabel } from "../../../src/foundation/list/index.js";

describe("selectPressOpen", () => {
	it("opens a closed popup and toggles one opened by a press", () => {
		expect(selectPressOpen(false, true, undefined, "mousedown")).toBe(true);
		expect(selectPressOpen(true, false, "click", "mousedown")).toBe(true);
		expect(selectPressOpen(true, true, "mousedown", "mousedown")).toBe(false);
	});

	it("keeps a key-opened popup open on mousedown but closes it on a click", () => {
		expect(selectPressOpen(true, true, "keydown", "mousedown")).toBe(true);
		expect(selectPressOpen(true, true, "keydown", "click")).toBe(false);
	});

	it("closes a popup with no open event, and keeps one a key-up or hover opened", () => {
		expect(selectPressOpen(true, true, undefined, "mousedown")).toBe(false);
		expect(selectPressOpen(true, true, "keyup", "click")).toBe(false);
		expect(selectPressOpen(true, true, "keyup", "mousedown")).toBe(true);
		expect(selectPressOpen(true, true, "mouseenter", "click")).toBe(true);
	});
});

describe("resolveValueDisplay", () => {
	it("shows the placeholder only while nothing is selected and items don't label null", () => {
		expect(resolveValueDisplay(null, false, true, undefined)).toEqual({ placeholder: true });
		expect(hasNullItemLabel({ null: "None" })).toBe(true);
		expect(resolveValueDisplay(null, false, true, [{ value: null, label: "None" }])).toEqual({
			placeholder: false,
			labels: ["None"],
		});
		expect(resolveValueDisplay(["a", "b"], true, true, { a: "A", b: "B" })).toEqual({
			placeholder: false,
			labels: ["A", "B"],
		});
	});

	it("shows the value's label without a placeholder, through itemToStringLabel when given", () => {
		expect(resolveValueDisplay(null, false, false, undefined)).toEqual({
			placeholder: false,
			labels: [""],
		});
		expect(resolveValueDisplay("a", true, true, undefined, (value) => `#${String(value)}`)).toEqual(
			{ placeholder: false, labels: ["#a"] },
		);
	});
});

describe("normalizeScrollOffset", () => {
	it("snaps offsets within a pixel of an edge", () => {
		expect(normalizeScrollOffset(0.6, 100)).toBe(0);
		expect(normalizeScrollOffset(99.4, 100)).toBe(100);
		expect(normalizeScrollOffset(50, 100)).toBe(50);
		expect(normalizeScrollOffset(5, 0)).toBe(0);
	});

	it("chooses the closest edge when tolerances overlap", () => {
		const max = SCROLL_EDGE_TOLERANCE_PX;

		expect(normalizeScrollOffset(0, max)).toBe(0);
		expect(normalizeScrollOffset(max, max)).toBe(max);
		expect(normalizeScrollOffset(max * 0.4, max)).toBe(0);
		expect(normalizeScrollOffset(max * 0.6, max)).toBe(max);
	});

	it("clamps an offset past either end", () => {
		expect(normalizeScrollOffset(-20, 100)).toBe(0);
		expect(normalizeScrollOffset(130, 100)).toBe(100);
		expect(getMaxScrollOffset(300, 100)).toBe(200);
		expect(getMaxScrollOffset(80, 100)).toBe(0);
	});
});

describe("scrollArrowVisibility", () => {
	it("shows the arrows away from the edges", () => {
		expect(scrollArrowVisibility(300, 100, 0)).toEqual({ up: false, down: true });
		expect(scrollArrowVisibility(300, 100, 100)).toEqual({ up: true, down: true });
		expect(scrollArrowVisibility(300, 100, 199.5)).toEqual({ up: true, down: false });
	});
});

describe("getScrollArrowTarget", () => {
	const items = Array.from({ length: 10 }, (_, index) => ({ top: index * 30, height: 30 }));

	it("scrolls by one item past the arrow", () => {
		// Down: the first two items fit above a 20px arrow in 100px, so the third is brought in.
		expect(getScrollArrowTarget(items, false, 0, 100, 20, 200)).toBe(10);
		// Up from 90: the fifth item is the first below the arrow, so the fourth goes under it.
		expect(getScrollArrowTarget(items, true, 90, 100, 20, 200)).toBe(70);
	});

	it("scrolls to the start or the end when no item is left that way", () => {
		expect(getScrollArrowTarget(items, true, 0, 100, 20, 200)).toBe(0);
		expect(getScrollArrowTarget(items, false, 200, 300, 20, 200)).toBe(200);
		expect(getScrollArrowTarget([null, null], true, 50, 100, 20, 200)).toBe(0);
	});
});

describe("item-aligned placement", () => {
	const rect = (x: number, y: number, width: number, height: number) => ({ x, y, width, height });
	const facts = (overrides: Partial<ItemAlignmentMeasures> = {}): ItemAlignmentMeasures => ({
		rtl: false,
		trigger: rect(50, 200, 120, 30),
		positioner: rect(0, 0, 140, 300),
		value: rect(60, 205, 80, 20),
		text: rect(12, 110, 80, 20),
		viewportWidth: 800,
		viewportHeight: 600,
		marginTop: Number.NaN,
		marginBottom: Number.NaN,
		minHeight: Number.NaN,
		popupBorderBottom: 0,
		maxPopupHeight: Infinity,
		scrollHeight: 600,
		...overrides,
	});

	describe("planItemAlignment", () => {
		it("lines the item text up with the value and defaults the margins", () => {
			const plan = planItemAlignment(facts());
			// The text moves 48px right to sit at the value's left edge.
			expect(plan.left).toBe(48);
			expect(plan.marginTop).toBe(10);
			expect(plan.minHeight).toBe(100);
			// 580px inside the margins; the text center is 105px below the value's.
			expect(plan.viewportHeight).toBe(580);
			expect(plan.idealHeight).toBe(580 - 230 + 30 + 105 + 10);
			expect(plan.height).toBe(Math.min(580, plan.idealHeight));
			expect(plan.scrollTop).toBe(plan.idealHeight - plan.height);
		});

		it("aligns inline ends in rtl and clamps into the viewport", () => {
			const rtl = planItemAlignment(facts({ rtl: true, value: null, text: null }));
			expect(rtl.left).toBe(170 - 140);
			const clamped = planItemAlignment(
				facts({ value: null, text: null, trigger: rect(-40, 200, 120, 30) }),
			);
			expect(clamped.left).toBe(5);
		});

		it("lines the text's inline end up with the value's in rtl", () => {
			const plan = planItemAlignment(facts({ rtl: true }));
			// The value ends at 140 and the text at 92: the popup moves 48px toward the inline end.
			expect(plan.left).toBe(48);
		});

		it("takes the margins and minimum height it is given", () => {
			const plan = planItemAlignment(facts({ marginTop: 20, marginBottom: 30, minHeight: 50 }));
			expect(plan.marginTop).toBe(20);
			expect(plan.marginBottom).toBe(30);
			expect(plan.minHeight).toBe(50);
			expect(plan.viewportHeight).toBe(550);
			expect(plan.maxHeight).toBe(500);
		});
	});

	describe("settleItemAlignment", () => {
		it("falls back near the viewport edges, below the minimum height, or when pinch-zoomed", () => {
			const near = facts({ trigger: rect(50, 10, 120, 30) });
			expect(settleItemAlignment(near, planItemAlignment(near), 300, false)).toEqual({
				fallback: true,
			});
			const ok = facts();
			const plan = planItemAlignment(ok);
			expect(settleItemAlignment(ok, plan, 300, true)).toEqual({ fallback: true });
			const settled = settleItemAlignment(ok, plan, 300, false);
			expect(settled.fallback).toBe(false);
		});

		it("falls back near the bottom edge, or when the popup is shorter than its minimum", () => {
			const low = facts({ trigger: rect(50, 570, 120, 30) });
			expect(settleItemAlignment(low, planItemAlignment(low), 300, false)).toEqual({
				fallback: true,
			});
			const short = facts({ minHeight: 500 });
			expect(settleItemAlignment(short, planItemAlignment(short), 300, false)).toEqual({
				fallback: true,
			});
		});

		it("pins to the top when the planned scroll reaches the maximum", () => {
			const ok = facts();
			const plan = planItemAlignment(ok);
			const settled = settleItemAlignment(ok, plan, plan.scrollTop, false);
			expect(settled).toMatchObject({ fallback: false, edge: "top", scrollTop: "max" });
		});

		it("pins to the bottom with the planned scroll, its origin at the text's center", () => {
			const ok = facts();
			const plan = planItemAlignment(ok);
			expect(settleItemAlignment(ok, plan, 300, false)).toEqual({
				fallback: false,
				edge: "bottom",
				top: 0,
				height: plan.height,
				scrollTop: plan.scrollTop,
				// The text's center is 120px down the 300px positioner.
				originY: 40,
				reachedMaxHeight: false,
			});
		});

		it("has no origin without the text, and 50% for an unmeasured positioner", () => {
			const noText = facts({ text: null, value: null });
			expect(settleItemAlignment(noText, planItemAlignment(noText), 300, false)).toMatchObject({
				originY: null,
			});
			const flat = facts({ positioner: rect(0, 0, 140, 0), scrollHeight: 50 });
			expect(settleItemAlignment(flat, planItemAlignment(flat), 300, false)).toMatchObject({
				originY: 50,
			});
		});

		it("reaches its maximum height at the popup's max-height", () => {
			const capped = facts({ maxPopupHeight: 200 });
			expect(settleItemAlignment(capped, planItemAlignment(capped), 300, false)).toMatchObject({
				reachedMaxHeight: true,
			});
		});
	});

	describe("planScrollGrowth", () => {
		it("grows a pinned popup by the scroll left toward its free edge", () => {
			expect(
				planScrollGrowth({
					edge: "bottom",
					currentHeight: 200,
					maxAvailableHeight: 400,
					scrollTop: 50,
					maxScrollTop: 300,
				}),
			).toEqual({ height: 250, scrollTop: 0, snap: false, reachedMaxHeight: false });
			expect(
				planScrollGrowth({
					edge: "top",
					currentHeight: 380,
					maxAvailableHeight: 400,
					scrollTop: 100,
					maxScrollTop: 300,
				}),
			).toMatchObject({ height: 400, reachedMaxHeight: true });
			// A sub-pixel distance from the edge is snapped into the height.
			expect(
				planScrollGrowth({
					edge: "bottom",
					currentHeight: 200,
					maxAvailableHeight: 400,
					scrollTop: 0.5,
					maxScrollTop: 300,
				}),
			).toEqual({ height: 200.5, scrollTop: 0, snap: true, reachedMaxHeight: false });
		});

		it("keeps the height at the edge, and scrolls to the re-measured maximum when pinned to the top", () => {
			expect(
				planScrollGrowth({
					edge: "top",
					currentHeight: 200,
					maxAvailableHeight: 400,
					scrollTop: 300,
					maxScrollTop: 300,
				}),
			).toEqual({ height: null, scrollTop: 300, snap: true, reachedMaxHeight: false });
			expect(
				planScrollGrowth({
					edge: "top",
					currentHeight: 200,
					maxAvailableHeight: 400,
					scrollTop: 250,
					maxScrollTop: 300,
				}),
			).toEqual({ height: 250, scrollTop: "max", snap: false, reachedMaxHeight: false });
		});

		it("scrolls back by the growth it couldn't take once the popup fills the viewport", () => {
			expect(
				planScrollGrowth({
					edge: "bottom",
					currentHeight: 380,
					maxAvailableHeight: 400,
					scrollTop: 50,
					maxScrollTop: 300,
				}),
			).toEqual({ height: 400, scrollTop: 30, snap: false, reachedMaxHeight: true });
		});
	});
});

describe("itemIndicatorState", () => {
	it("holds the item's selection and the indicator's transition", () => {
		expect(itemIndicatorState(true, "ending")).toEqual({
			selected: true,
			transitionStatus: "ending",
		});
	});
});
