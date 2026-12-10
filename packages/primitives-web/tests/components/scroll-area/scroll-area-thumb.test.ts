// ScrollArea.Thumb: where it may be placed, gestures with no viewport mounted, a handler that
// unmounts what the thumb sits in, and its scrolling state per axis (on fake time, where the DOM
// is read with plain `expect`: a retrying `expect.element` would advance the fake clock).
import { SCROLL_TIMEOUT } from "@sohedra/primitives-core/scroll-area";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";

import { dispatch } from "../../kit/kit-events.js";
import { mockProperties, scrollWithEvent } from "../../kit/kit-scroll.js";
import { rest, useFakeTime } from "../../kit/kit-time.js";
import ScrollAreaScrollbars from "./fixtures/scroll-area-scrollbars.svelte";
import ScrollAreaThumbOutsideScrollbar from "./fixtures/scroll-area-thumb-outside-scrollbar.svelte";
import ScrollAreaThumbUnmount from "./fixtures/scroll-area-thumb-unmount.svelte";

const FULL_VIEWPORT = { "data-testid": "viewport", style: "width: 100%; height: 100%" };

describe("ScrollArea.Thumb", () => {
	it("throws a descriptive error when rendered outside <ScrollArea.Scrollbar>", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(render(ScrollAreaThumbOutsideScrollbar)).rejects.toThrow(
				"Sohedra: <ScrollArea.Thumb> must be placed within <ScrollArea.Scrollbar>.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	it("handles a thumb gesture when no viewport is mounted", async () => {
		const screen = await render(ScrollAreaScrollbars, {
			scrollbars: [{ props: { keepMounted: true }, thumb: { "data-testid": "thumb" } }],
		});

		const thumb = screen.getByTestId("thumb").element() as HTMLElement;
		mockProperties(thumb, { setPointerCapture: () => {}, hasPointerCapture: () => false });

		dispatch(thumb, "pointerdown", { button: 0, clientY: 0, pointerId: 1 });
		dispatch(thumb, "pointermove", { clientY: 20, pointerId: 1, buttons: 1 });

		// Without a viewport there is nothing to scroll, so the drag never consumes the move.
		expect(thumb).not.toHaveAttribute("data-scrolling");
		expect(thumb.style.transform).toBe("");

		dispatch(thumb, "pointerup", { pointerId: 1 });
		expect(thumb).not.toHaveAttribute("data-scrolling");
	});

	it("handles the scrollbar unmounting from a user pointer-move callback", async () => {
		const screen = await render(ScrollAreaThumbUnmount, { unmountOn: "pointermove" });

		const viewport = screen.getByTestId("viewport").element();
		const thumb = screen.getByTestId("thumb").element();
		mockProperties(thumb, { setPointerCapture: () => {} });

		dispatch(thumb, "pointerdown", { button: 0, clientY: 0, pointerId: 1 });
		expect(() =>
			dispatch(thumb, "pointermove", { clientY: 20, pointerId: 1, buttons: 1 }),
		).not.toThrow();

		expect(screen.getByTestId("scrollbar").query()).toBe(null);
		expect(viewport.scrollTop).toBe(0);
	});

	it("handles the viewport unmounting from a user pointer-up callback", async () => {
		const screen = await render(ScrollAreaThumbUnmount, { unmountOn: "pointerup" });

		const viewport = screen.getByTestId("viewport").element() as HTMLElement;
		const thumb = screen.getByTestId("thumb").element();
		mockProperties(thumb, { setPointerCapture: () => {}, hasPointerCapture: () => false });

		dispatch(thumb, "pointerdown", { button: 0, clientY: 0, pointerId: 1 });
		expect(viewport.style.scrollSnapType).toBe("none");

		expect(() => dispatch(thumb, "pointerup", { pointerId: 1 })).not.toThrow();
		expect(screen.getByTestId("viewport").query()).toBe(null);
	});

	describe("data-scrolling attribute", () => {
		useFakeTime();

		it("adds [data-scrolling] attribute when viewport is scrolled in the correct direction", async () => {
			const screen = await render(ScrollAreaScrollbars, {
				rootProps: { style: "width: 200px; height: 200px" },
				viewportProps: FULL_VIEWPORT,
				contentStyle: "width: 1000px; height: 1000px",
				scrollbars: [
					{
						props: { orientation: "vertical", keepMounted: true },
						thumb: { "data-testid": "vertical" },
					},
					{
						props: { orientation: "horizontal", keepMounted: true },
						thumb: { "data-testid": "horizontal" },
					},
				],
			});

			const verticalThumb = screen.getByTestId("vertical").element();
			const horizontalThumb = screen.getByTestId("horizontal").element();
			const viewport = screen.getByTestId("viewport").element() as HTMLElement;

			expect(verticalThumb).not.toHaveAttribute("data-scrolling");
			expect(horizontalThumb).not.toHaveAttribute("data-scrolling");

			dispatch(viewport, "pointerenter");
			scrollWithEvent(viewport, { top: 1 });

			expect(verticalThumb).toHaveAttribute("data-scrolling", "");
			expect(horizontalThumb).not.toHaveAttribute("data-scrolling");

			await rest(SCROLL_TIMEOUT - 1);

			expect(verticalThumb).toHaveAttribute("data-scrolling", "");
			expect(horizontalThumb).not.toHaveAttribute("data-scrolling");

			dispatch(viewport, "pointerenter");
			scrollWithEvent(viewport, { left: 1 });

			await rest(1);

			expect(verticalThumb).not.toHaveAttribute("data-scrolling");
			expect(horizontalThumb).toHaveAttribute("data-scrolling");

			await rest(SCROLL_TIMEOUT - 2);

			expect(verticalThumb).not.toHaveAttribute("data-scrolling");
			expect(horizontalThumb).toHaveAttribute("data-scrolling");

			await rest(1);

			expect(verticalThumb).not.toHaveAttribute("data-scrolling");
			expect(horizontalThumb).not.toHaveAttribute("data-scrolling");
		});
	});
});
