// A press on a scrollbar's track: which presses it takes, where it scrolls to on each axis and
// text direction, how it keeps the press off the page's focus and off the viewport's scroll snap,
// and why a thumb as large as its track never makes the scroll jump.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";

import { dispatch } from "../../kit/kit-events.js";
import { mockProperties } from "../../kit/kit-scroll.js";
import ScrollAreaScrollbars from "./fixtures/scroll-area-scrollbars.svelte";

type TextDirection = "ltr" | "rtl";

const SIZED_ROOT = { style: "width: 200px; height: 200px" };
const FULL_VIEWPORT = { "data-testid": "viewport", style: "width: 100%; height: 100%" };
const LARGE_CONTENT = "width: 1000px; height: 1000px";

describe("ScrollArea.Scrollbar", () => {
	describe("track pointer down", () => {
		it("ignores non-primary pointer presses", async () => {
			const screen = await render(ScrollAreaScrollbars, {
				viewportProps: { "data-testid": "viewport", style: "scroll-snap-type: y mandatory" },
				scrollbars: [{ props: { "data-testid": "scrollbar", keepMounted: true }, thumb: {} }],
			});

			const viewport = screen.getByTestId("viewport").element() as HTMLElement;
			dispatch(screen.getByTestId("scrollbar"), "pointerdown", {
				button: 2,
				clientY: 100,
				pointerId: 1,
			});

			expect(viewport.scrollTop).toBe(0);
			expect(viewport.style.scrollSnapType).toBe("y mandatory");
		});

		it("handles a track press when no viewport is mounted", async () => {
			const screen = await render(ScrollAreaScrollbars, {
				scrollbars: [{ props: { "data-testid": "scrollbar", keepMounted: true }, thumb: {} }],
			});

			const scrollbar = screen.getByTestId("scrollbar");
			dispatch(scrollbar, "pointerdown", { button: 0, clientY: 100, pointerId: 1 });

			await expect.element(scrollbar).not.toHaveAttribute("data-scrolling");
		});

		it("does not start a track gesture without a thumb", async () => {
			const screen = await render(ScrollAreaScrollbars, {
				viewportProps: { "data-testid": "viewport", style: "scroll-snap-type: y mandatory" },
				scrollbars: [{ props: { "data-testid": "scrollbar", keepMounted: true } }],
			});

			const viewport = screen.getByTestId("viewport").element() as HTMLElement;
			dispatch(screen.getByTestId("scrollbar"), "pointerdown", {
				button: 0,
				clientY: 100,
				pointerId: 1,
			});

			expect(viewport.scrollTop).toBe(0);
			expect(viewport.style.scrollSnapType).toBe("y mandatory");
		});

		/** A vertical track with the metrics a 200px viewport over 1000px of content would give. */
		async function renderVerticalTrack() {
			const screen = await render(ScrollAreaScrollbars, {
				rootProps: SIZED_ROOT,
				viewportProps: FULL_VIEWPORT,
				contentStyle: LARGE_CONTENT,
				scrollbars: [
					{
						props: { orientation: "vertical", "data-testid": "vertical", keepMounted: true },
						thumb: { "data-testid": "thumb" },
					},
				],
			});

			const viewport = screen.getByTestId("viewport").element() as HTMLDivElement;
			const verticalScrollbar = screen.getByTestId("vertical").element();
			const thumb = screen.getByTestId("thumb").element();

			mockProperties(
				viewport,
				{ clientHeight: 200, scrollHeight: 1000, scrollTop: 0 },
				{ writable: ["scrollTop"] },
			);
			mockProperties(verticalScrollbar, {
				offsetHeight: 200,
				getBoundingClientRect: () => ({ top: 0 }),
			});

			return { viewport, verticalScrollbar, thumb };
		}

		it("ignores thumb clicks when the native path differs from the synthetic target", async () => {
			const { viewport, thumb } = await renderVerticalTrack();

			mockProperties(thumb, { offsetHeight: 40, setPointerCapture: () => {} });

			// The scrollbar's listener sees the thumb (the shadow host); the composed path starts
			// inside the thumb's shadow root.
			const inner = thumb.attachShadow({ mode: "open" }).appendChild(document.createElement("div"));
			const event = new PointerEvent("pointerdown", {
				bubbles: true,
				composed: true,
				button: 0,
				clientY: 160,
				pointerId: 1,
			});

			dispatch(inner, event);

			expect(viewport.scrollTop).toBe(0);
		});

		it("marks the scroll area as scrolling when pressing the track", async () => {
			const { viewport, verticalScrollbar, thumb } = await renderVerticalTrack();

			mockProperties(thumb, { offsetHeight: 40, setPointerCapture: () => {} });

			dispatch(verticalScrollbar, "pointerdown", { button: 0, clientY: 160, pointerId: 1 });

			expect(viewport.scrollTop).not.toBe(0);
			await expect.element(verticalScrollbar).toHaveAttribute("data-scrolling");
		});

		it("clears track drag state on pointer cancel", async () => {
			const { viewport, verticalScrollbar, thumb } = await renderVerticalTrack();

			mockProperties(thumb, {
				offsetHeight: 40,
				setPointerCapture: () => {},
				hasPointerCapture: () => false,
			});

			dispatch(verticalScrollbar, "pointerdown", { button: 0, clientY: 160, pointerId: 1 });

			const scrollTopAfterTrackPress = viewport.scrollTop;

			dispatch(verticalScrollbar, "pointercancel", { pointerId: 1 });
			dispatch(thumb, "pointermove", { clientY: 180, pointerId: 1, buttons: 1 });

			expect(viewport.scrollTop).toBe(scrollTopAfterTrackPress);
		});
	});

	// Native scrollbars keep focus for every button, not just the primary one: the press is
	// cancelled, which is what suppresses the browser's focus move.
	describe("track mouse down", () => {
		async function renderScrollbarWithThumb() {
			return render(ScrollAreaScrollbars, {
				viewportProps: { "data-testid": "viewport" },
				scrollbars: [
					{
						props: { "data-testid": "scrollbar", keepMounted: true },
						thumb: { "data-testid": "thumb" },
					},
				],
			});
		}

		it.each([
			{ name: "primary", button: 0 },
			{ name: "middle", button: 1 },
			{ name: "secondary", button: 2 },
		])(
			"cancels a $name press on the track so focus stays on the active element",
			async ({ button }) => {
				const screen = await renderScrollbarWithThumb();

				const event = new MouseEvent("mousedown", { bubbles: true, cancelable: true, button });
				dispatch(screen.getByTestId("scrollbar"), event);

				expect(event.defaultPrevented).toBe(true);
			},
		);

		it("cancels the press on the thumb so focus stays on the active element", async () => {
			const screen = await renderScrollbarWithThumb();

			const event = new MouseEvent("mousedown", { bubbles: true, cancelable: true, button: 0 });
			dispatch(screen.getByTestId("thumb"), event);

			expect(event.defaultPrevented).toBe(true);
		});
	});

	// The vertical and horizontal track-click branches are one axis-parameterized path: real
	// layout pins the horizontal LTR path and the RTL inversion.
	describe("track click by axis", () => {
		async function renderAxisTrack(
			orientation: "horizontal" | "vertical",
			direction: TextDirection,
		) {
			const screen = await render(ScrollAreaScrollbars, {
				rtl: direction === "rtl",
				rootProps: { style: `width: 200px; height: 200px; direction: ${direction}` },
				viewportProps: FULL_VIEWPORT,
				contentStyle: LARGE_CONTENT,
				scrollbars: [
					{
						props: { orientation, "data-testid": "scrollbar", keepMounted: true },
						thumb: { "data-testid": "thumb" },
					},
				],
			});

			const viewport = screen.getByTestId("viewport").element() as HTMLDivElement;
			const scrollbar = screen.getByTestId("scrollbar").element();
			const thumb = screen.getByTestId("thumb").element() as HTMLElement;
			await expect.poll(() => thumb.offsetWidth + thumb.offsetHeight).toBeGreaterThan(0);

			return { viewport, scrollbar };
		}

		it("scrolls down when clicking below the thumb on a vertical track", async () => {
			const { viewport, scrollbar } = await renderAxisTrack("vertical", "ltr");
			const rect = scrollbar.getBoundingClientRect();

			dispatch(scrollbar, "pointerdown", {
				button: 0,
				clientX: rect.left + rect.width / 2,
				clientY: rect.bottom - 5,
				pointerId: 1,
			});

			expect(viewport.scrollTop).toBeGreaterThan(0);
		});

		it("scrolls right when clicking the end of a horizontal LTR track", async () => {
			const { viewport, scrollbar } = await renderAxisTrack("horizontal", "ltr");
			const rect = scrollbar.getBoundingClientRect();

			dispatch(scrollbar, "pointerdown", {
				button: 0,
				clientX: rect.right - 5,
				clientY: rect.top + rect.height / 2,
				pointerId: 1,
			});

			expect(viewport.scrollLeft).toBeGreaterThan(0);
		});

		it("scrolls into the negative RTL range when clicking a horizontal RTL track", async () => {
			const { viewport, scrollbar } = await renderAxisTrack("horizontal", "rtl");
			const rect = scrollbar.getBoundingClientRect();

			dispatch(scrollbar, "pointerdown", {
				button: 0,
				clientX: rect.left + 5,
				clientY: rect.top + rect.height / 2,
				pointerId: 1,
			});

			expect(viewport.scrollLeft).toBeLessThan(0);
		});
	});

	// The jump-to-click assignment must run with snapping already disabled, or the assigned
	// position quantizes to the nearest snap point and the thumb stays offset from the pointer
	// for the whole drag.
	describe("scroll snap on track press", () => {
		it("does not snap the initial jump-to-click position", async () => {
			const screen = await render(ScrollAreaScrollbars, {
				rootProps: { style: "width: 400px; height: 200px" },
				viewportProps: {
					"data-testid": "viewport",
					style: "width: 100%; height: 100%; scroll-snap-type: x mandatory",
				},
				snapItems: 10,
				scrollbars: [
					{
						props: { orientation: "horizontal", "data-testid": "scrollbar", keepMounted: true },
						thumb: { "data-testid": "thumb" },
					},
				],
			});

			const viewport = screen.getByTestId("viewport").element() as HTMLDivElement;
			const scrollbar = screen.getByTestId("scrollbar").element() as HTMLElement;
			const thumb = screen.getByTestId("thumb").element() as HTMLElement;
			await expect.poll(() => thumb.offsetWidth).toBeGreaterThan(0);

			// Aim mid-way between the 800 and 1000 snap points (200px items).
			const targetScroll = 900;
			const maxScroll = viewport.scrollWidth - viewport.clientWidth;
			const maxThumbOffset = scrollbar.offsetWidth - thumb.offsetWidth;
			const rect = scrollbar.getBoundingClientRect();
			const clickX =
				rect.left + (targetScroll / maxScroll) * maxThumbOffset + thumb.offsetWidth / 2;

			dispatch(scrollbar, "pointerdown", {
				button: 0,
				clientX: clickX,
				clientY: rect.top + rect.height / 2,
				pointerId: 1,
			});

			expect(Math.abs(viewport.scrollLeft - targetScroll)).toBeLessThanOrEqual(1);

			// Releasing restores snapping, which re-snaps to the nearest snap point.
			dispatch(scrollbar, "pointerup", { pointerId: 1 });
			await expect.poll(() => viewport.scrollLeft % 200).toBe(0);
		});
	});

	// A short or heavily padded track drives `maxThumbOffset` to zero or negative once the thumb
	// hits its minimum size. Dragging the thumb then divides by a non-positive offset, teleporting
	// the scroll position to an extreme instead of moving proportionally. A 16px track ties the
	// floored thumb to the track length (offset 0); a 10px track is shorter than the floored
	// thumb (negative offset).
	describe("non-positive thumb offset", () => {
		async function renderShortTrack(trackHeight: number) {
			const screen = await render(ScrollAreaScrollbars, {
				rootProps: SIZED_ROOT,
				viewportProps: FULL_VIEWPORT,
				contentStyle: LARGE_CONTENT,
				scrollbars: [
					{
						props: {
							orientation: "vertical",
							"data-testid": "vertical",
							keepMounted: true,
							style: `height: ${trackHeight}px; bottom: auto; width: 12px`,
						},
						thumb: { "data-testid": "thumb" },
					},
				],
			});

			const viewport = screen.getByTestId("viewport").element() as HTMLDivElement;
			const verticalScrollbar = screen.getByTestId("vertical").element();
			const thumb = screen.getByTestId("thumb").element() as HTMLElement;
			await expect.poll(() => thumb.offsetHeight).toBeGreaterThan(0);

			return { viewport, verticalScrollbar, thumb };
		}

		it("does not jump the scroll when dragging a thumb that fills the track", async () => {
			const { viewport, thumb } = await renderShortTrack(16);

			// Park the scroll mid-range so an erroneous jump to an edge is detectable.
			viewport.scrollTop = 400;
			dispatch(thumb, "pointerdown", { button: 0, clientY: 0, pointerId: 1 });
			dispatch(thumb, "pointermove", { clientY: 5, pointerId: 1, buttons: 1 });

			expect(viewport.scrollTop).toBe(400);
		});

		it("does not jump the scroll when dragging a thumb taller than the track", async () => {
			const { viewport, thumb } = await renderShortTrack(10);

			viewport.scrollTop = 400;
			dispatch(thumb, "pointerdown", { button: 0, clientY: 0, pointerId: 1 });
			dispatch(thumb, "pointermove", { clientY: 5, pointerId: 1, buttons: 1 });

			expect(viewport.scrollTop).toBe(400);
		});

		it("does not jump the scroll when clicking a track whose thumb fills the track", async () => {
			const { viewport, verticalScrollbar } = await renderShortTrack(16);

			viewport.scrollTop = 400;
			dispatch(verticalScrollbar, "pointerdown", { button: 0, clientY: 5, pointerId: 1 });

			expect(viewport.scrollTop).toBe(400);
		});

		it("does not jump the scroll when clicking a track whose thumb is taller than the track", async () => {
			const { viewport, verticalScrollbar } = await renderShortTrack(10);

			viewport.scrollTop = 400;
			dispatch(verticalScrollbar, "pointerdown", { button: 0, clientY: 5, pointerId: 1 });

			expect(viewport.scrollTop).toBe(400);
		});
	});
});
