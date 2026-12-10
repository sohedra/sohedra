// Overscroll feedback: while Safari rubber-bands the viewport past its range, the thumb shrinks
// and stays pinned to the edge the overscroll is past, per axis and text direction, and it
// returns to its resting size once the viewport settles back into range.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";

import { dispatch } from "../../kit/kit-events.js";
import ScrollAreaDemo from "./fixtures/scroll-area-demo.svelte";

// Only Safari reports an out-of-range `scrollTop`/`scrollLeft` while rubber-banding, and the
// browser clamps the property on assignment, so the getter is mocked to emulate it against
// real layout.
const VIEWPORT_SIZE = 200;
const CONTENT_SIZE = 1000;
const MAX_SCROLL = CONTENT_SIZE - VIEWPORT_SIZE;

async function renderScrollArea(
	orientation: "vertical" | "horizontal",
	textDirection: "ltr" | "rtl" = "ltr",
) {
	const screen = await render(ScrollAreaDemo, {
		direction: textDirection,
		rootProps: {
			style: `width: ${VIEWPORT_SIZE}px; height: ${VIEWPORT_SIZE}px; direction: ${textDirection}`,
		},
		contentStyle: `width: ${orientation === "horizontal" ? `${CONTENT_SIZE}px` : "100%"}; height: ${orientation === "vertical" ? `${CONTENT_SIZE}px` : "100%"}`,
		scrollbars: [
			{
				orientation,
				props: { "data-testid": "scrollbar", keepMounted: true },
				thumb: { "data-testid": "thumb" },
			},
		],
	});

	const viewport = screen.getByTestId("viewport").element() as HTMLDivElement;
	const scrollbar = screen.getByTestId("scrollbar").element();
	const thumb = screen.getByTestId("thumb").element();
	const axis = orientation === "vertical" ? "height" : "width";
	await vi.waitFor(() => expect(thumb.getBoundingClientRect()[axis]).toBeGreaterThan(0));

	return { viewport, scrollbar, thumb };
}

function overscroll(viewport: HTMLDivElement, prop: "scrollTop" | "scrollLeft", value: number) {
	Object.defineProperty(viewport, prop, { configurable: true, get: () => value });
	dispatch(viewport, "scroll");
}

describe("ScrollArea.Viewport", () => {
	describe("overscroll feedback", () => {
		it("shrinks and pins the thumb to the start edge while overscrolling past the top", async () => {
			const { viewport, scrollbar, thumb } = await renderScrollArea("vertical");

			const restingHeight = thumb.getBoundingClientRect().height;

			overscroll(viewport, "scrollTop", -50);

			// Shrinks, but damped by the content length rather than subtracting the raw pixels
			// (a 1:1 subtraction of 50px would collapse this thumb to its minimum size).
			await vi.waitFor(() =>
				expect(thumb.getBoundingClientRect().height).toBeLessThan(restingHeight),
			);
			expect(thumb.getBoundingClientRect().height).toBeGreaterThan(restingHeight * 0.9);
			// Pinned to the top edge of the track.
			expect(thumb.getBoundingClientRect().top).toBeCloseTo(
				scrollbar.getBoundingClientRect().top,
				0,
			);
		});

		it("shrinks and pins the thumb to the end edge while overscrolling past the bottom", async () => {
			const { viewport, scrollbar, thumb } = await renderScrollArea("vertical");

			const restingHeight = thumb.getBoundingClientRect().height;

			overscroll(viewport, "scrollTop", MAX_SCROLL + 50);

			await vi.waitFor(() =>
				expect(thumb.getBoundingClientRect().height).toBeLessThan(restingHeight),
			);
			expect(thumb.getBoundingClientRect().height).toBeGreaterThan(restingHeight * 0.9);
			// Pinned to the bottom edge of the track.
			expect(thumb.getBoundingClientRect().bottom).toBeCloseTo(
				scrollbar.getBoundingClientRect().bottom,
				0,
			);
		});

		it("restores the resting thumb size once the viewport settles back into range", async () => {
			const { viewport, thumb } = await renderScrollArea("vertical");

			const restingHeight = thumb.getBoundingClientRect().height;

			overscroll(viewport, "scrollTop", -50);
			await vi.waitFor(() =>
				expect(thumb.getBoundingClientRect().height).toBeLessThan(restingHeight),
			);

			overscroll(viewport, "scrollTop", 100);
			await vi.waitFor(() =>
				expect(thumb.getBoundingClientRect().height).toBeCloseTo(restingHeight, 0),
			);
		});

		it("shrinks and pins the horizontal thumb to the inline start while overscrolling (LTR)", async () => {
			const { viewport, scrollbar, thumb } = await renderScrollArea("horizontal");

			const restingWidth = thumb.getBoundingClientRect().width;

			overscroll(viewport, "scrollLeft", -50);

			await vi.waitFor(() =>
				expect(thumb.getBoundingClientRect().width).toBeLessThan(restingWidth),
			);
			expect(thumb.getBoundingClientRect().width).toBeGreaterThan(restingWidth * 0.9);
			// Inline start is the left edge in LTR.
			expect(thumb.getBoundingClientRect().left).toBeCloseTo(
				scrollbar.getBoundingClientRect().left,
				0,
			);
		});

		it("shrinks and pins the horizontal thumb to the inline end while overscrolling (LTR)", async () => {
			const { viewport, scrollbar, thumb } = await renderScrollArea("horizontal");

			const restingWidth = thumb.getBoundingClientRect().width;

			overscroll(viewport, "scrollLeft", MAX_SCROLL + 50);

			await vi.waitFor(() =>
				expect(thumb.getBoundingClientRect().width).toBeLessThan(restingWidth),
			);
			expect(thumb.getBoundingClientRect().width).toBeGreaterThan(restingWidth * 0.9);
			// Inline end is the right edge in LTR.
			expect(thumb.getBoundingClientRect().right).toBeCloseTo(
				scrollbar.getBoundingClientRect().right,
				0,
			);
		});

		it("shrinks and pins the horizontal thumb to the inline start while overscrolling (RTL)", async () => {
			const { viewport, scrollbar, thumb } = await renderScrollArea("horizontal", "rtl");

			const restingWidth = thumb.getBoundingClientRect().width;

			// RTL scrolls from 0 toward `-MAX_SCROLL`; overscrolling the inline start goes positive.
			overscroll(viewport, "scrollLeft", 50);

			await vi.waitFor(() =>
				expect(thumb.getBoundingClientRect().width).toBeLessThan(restingWidth),
			);
			expect(thumb.getBoundingClientRect().width).toBeGreaterThan(restingWidth * 0.9);
			// Inline start is the right edge in RTL.
			expect(thumb.getBoundingClientRect().right).toBeCloseTo(
				scrollbar.getBoundingClientRect().right,
				0,
			);
		});

		it("shrinks and pins the horizontal thumb to the inline end while overscrolling (RTL)", async () => {
			const { viewport, scrollbar, thumb } = await renderScrollArea("horizontal", "rtl");

			const restingWidth = thumb.getBoundingClientRect().width;

			// RTL overscroll past the inline end goes beyond `-MAX_SCROLL`.
			overscroll(viewport, "scrollLeft", -(MAX_SCROLL + 50));

			await vi.waitFor(() =>
				expect(thumb.getBoundingClientRect().width).toBeLessThan(restingWidth),
			);
			expect(thumb.getBoundingClientRect().width).toBeGreaterThan(restingWidth * 0.9);
			// Inline end is the left edge in RTL.
			expect(thumb.getBoundingClientRect().left).toBeCloseTo(
				scrollbar.getBoundingClientRect().left,
				0,
			);
		});
	});
});
