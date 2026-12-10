// The wheel over a scrollbar scrolls the viewport along the scrollbar's axis, through the negative
// range of a right-to-left viewport, and clamps at both edges, where it lets the page scroll on.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";

import { mockProperties, wheel } from "../../kit/kit-scroll.js";
import ScrollAreaScrollbars from "./fixtures/scroll-area-scrollbars.svelte";

type TextDirection = "ltr" | "rtl";

const FULL_VIEWPORT = { "data-testid": "viewport", style: "width: 100%; height: 100%" };
const LARGE_CONTENT = "width: 1000px; height: 1000px";

describe("ScrollArea.Scrollbar", () => {
	describe("wheel", () => {
		async function renderWheelTest(props: {
			direction?: TextDirection;
			orientation?: "horizontal" | "vertical";
			scrollLeft?: number;
			scrollTop?: number;
		}) {
			const {
				direction = "ltr",
				orientation = "horizontal",
				scrollLeft = 0,
				scrollTop = 0,
			} = props;

			const screen = await render(ScrollAreaScrollbars, {
				rtl: direction === "rtl",
				rootProps: { style: `width: 200px; height: 200px; direction: ${direction}` },
				viewportProps: FULL_VIEWPORT,
				contentStyle: LARGE_CONTENT,
				scrollbars: [{ props: { orientation, "data-testid": "scrollbar", keepMounted: true } }],
			});

			const viewport = screen.getByTestId("viewport").element() as HTMLDivElement;
			const scrollbar = screen.getByTestId("scrollbar");

			mockProperties(
				viewport,
				{
					clientHeight: 200,
					clientWidth: 200,
					scrollHeight: 1000,
					scrollWidth: 1000,
					scrollLeft,
					scrollTop,
				},
				{ writable: ["scrollLeft", "scrollTop"] },
			);

			return { viewport, scrollbar };
		}

		it("allows horizontal scrolling away from the RTL start edge", async () => {
			const { viewport, scrollbar } = await renderWheelTest({ direction: "rtl" });

			wheel(scrollbar.element(), { deltaX: -50 });

			expect(viewport.scrollLeft).toBe(-50);
		});

		it("clamps horizontal LTR wheel scrolling at both edges", async () => {
			const { viewport, scrollbar } = await renderWheelTest({ direction: "ltr" });

			wheel(scrollbar.element(), { deltaX: -50 });
			expect(viewport.scrollLeft).toBe(0);

			viewport.scrollLeft = 790;
			wheel(scrollbar.element(), { deltaX: 50 });
			expect(viewport.scrollLeft).toBe(800);

			wheel(scrollbar.element(), { deltaX: 50 });
			expect(viewport.scrollLeft).toBe(800);
		});

		it("clamps horizontal RTL wheel scrolling at both edges", async () => {
			const { viewport, scrollbar } = await renderWheelTest({ direction: "rtl" });

			wheel(scrollbar.element(), { deltaX: 50 });
			expect(viewport.scrollLeft).toBe(0);

			viewport.scrollLeft = -100;
			wheel(scrollbar.element(), { deltaX: 50 });
			expect(viewport.scrollLeft).toBe(-50);

			viewport.scrollLeft = -790;
			wheel(scrollbar.element(), { deltaX: -50 });
			expect(viewport.scrollLeft).toBe(-800);

			wheel(scrollbar.element(), { deltaX: -50 });
			expect(viewport.scrollLeft).toBe(-800);

			viewport.scrollLeft = -10;
			wheel(scrollbar.element(), { deltaX: 50 });
			expect(viewport.scrollLeft).toBe(0);
		});

		it("clamps vertical wheel scrolling at both edges", async () => {
			const { viewport, scrollbar } = await renderWheelTest({ orientation: "vertical" });

			wheel(scrollbar.element(), { deltaY: -50 });
			expect(viewport.scrollTop).toBe(0);

			viewport.scrollTop = 790;
			wheel(scrollbar.element(), { deltaY: 50 });
			expect(viewport.scrollTop).toBe(800);

			wheel(scrollbar.element(), { deltaY: 50 });
			expect(viewport.scrollTop).toBe(800);
		});

		it("preventDefaults only when it consumes the scroll, allowing chaining at edges", async () => {
			const { viewport, scrollbar } = await renderWheelTest({ orientation: "vertical" });

			// Mid-range: the wheel scroll is consumed, so the event is cancelled.
			viewport.scrollTop = 400;
			// The kit's `wheel` returns the `dispatchEvent` result: `false` when `preventDefault` was called.
			expect(wheel(scrollbar.element(), { deltaY: 50 })).toBe(false);

			// At the end edge scrolling further: not consumed, so the event chains to the parent/page.
			viewport.scrollTop = 800;
			expect(wheel(scrollbar.element(), { deltaY: 50 })).toBe(true);

			// At the start edge scrolling further backward, the event chains too.
			viewport.scrollTop = 0;
			expect(wheel(scrollbar.element(), { deltaY: -50 })).toBe(true);
		});

		it("ignores zero-delta wheel events", async () => {
			const { viewport, scrollbar } = await renderWheelTest({
				orientation: "vertical",
				scrollTop: 400,
			});

			expect(wheel(scrollbar.element(), { deltaY: 0 })).toBe(true);
			expect(viewport.scrollTop).toBe(400);
			await expect.element(scrollbar).not.toHaveAttribute("data-scrolling");
		});

		it("does not intercept browser zoom gestures", async () => {
			const { viewport, scrollbar } = await renderWheelTest({
				orientation: "vertical",
				scrollTop: 400,
			});

			expect(wheel(scrollbar.element(), { ctrlKey: true, deltaY: 50 })).toBe(true);
			expect(viewport.scrollTop).toBe(400);
			await expect.element(scrollbar).not.toHaveAttribute("data-scrolling");
		});

		it("marks the scroll area as scrolling when wheeling over the scrollbar", async () => {
			const { scrollbar } = await renderWheelTest({ orientation: "vertical" });

			wheel(scrollbar.element(), { deltaY: 50 });

			await expect.element(scrollbar).toHaveAttribute("data-scrolling");
		});

		it("marks the scroll area as scrolling when wheeling over the horizontal scrollbar", async () => {
			const { scrollbar } = await renderWheelTest({ orientation: "horizontal" });

			wheel(scrollbar.element(), { deltaX: 50 });

			await expect.element(scrollbar).toHaveAttribute("data-scrolling");
		});

		it("does not mark the scroll area as scrolling when chaining at an edge", async () => {
			const { viewport, scrollbar } = await renderWheelTest({ orientation: "vertical" });

			// At the end edge scrolling further chains to the page without consuming the
			// scroll, so the area must not be marked as scrolling.
			viewport.scrollTop = 800;
			wheel(scrollbar.element(), { deltaY: 50 });

			await expect.element(scrollbar).not.toHaveAttribute("data-scrolling");
		});

		it("registers after the horizontal scrollbar becomes visible", async () => {
			const screen = await render(ScrollAreaScrollbars, {
				rtl: true,
				rootProps: { style: "width: 200px; height: 200px; direction: rtl" },
				viewportProps: FULL_VIEWPORT,
				contentStyle: "width: 1000px; height: 200px",
				scrollbars: [
					{ props: { orientation: "horizontal", "data-testid": "horizontal" }, thumb: {} },
				],
			});

			const viewport = screen.getByTestId("viewport").element() as HTMLDivElement;
			const horizontalScrollbar = screen.getByTestId("horizontal");

			await expect.element(horizontalScrollbar).toHaveAttribute("data-has-overflow-x");

			wheel(horizontalScrollbar.element(), { deltaX: -50 });

			expect(viewport.scrollLeft).toBe(-50);
		});
	});
});
