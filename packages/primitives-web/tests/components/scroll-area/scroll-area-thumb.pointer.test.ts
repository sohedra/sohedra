// Dragging a thumb: the scroll it follows along each axis and text direction, how the drag ends
// (a release, a cancel, a move the button isn't held for), which pointer owns it, and how it
// keeps the viewport's scroll snap off while it runs.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { holdPointer } from "../../kit/kit-pointer.js";
import { mockProperties } from "../../kit/kit-scroll.js";
import ScrollAreaScrollbars from "./fixtures/scroll-area-scrollbars.svelte";

const FULL_VIEWPORT = { "data-testid": "viewport", style: "width: 100%; height: 100%" };

describe("ScrollArea.Thumb", () => {
	describe("horizontal dragging", () => {
		async function renderHorizontal(direction: "ltr" | "rtl") {
			const screen = await render(ScrollAreaScrollbars, {
				rtl: direction === "rtl",
				rootProps: { style: `width: 200px; height: 200px; direction: ${direction}` },
				viewportProps: FULL_VIEWPORT,
				contentStyle: "width: 1000px; height: 200px",
				scrollbars: [
					{
						props: {
							orientation: "horizontal",
							"data-testid": "scrollbar",
							keepMounted: true,
							style: "display: flex; width: 200px; height: 10px",
						},
						thumb: { "data-testid": "thumb" },
					},
				],
			});

			const viewport = screen.getByTestId("viewport").element() as HTMLElement;
			const scrollbar = screen.getByTestId("scrollbar");
			const thumb = screen.getByTestId("thumb");
			await expect.poll(() => (thumb.element() as HTMLElement).offsetWidth).toBeGreaterThan(0);

			return { scrollbar, thumb, viewport };
		}

		/** The pointer's position within the scrollbar, `shift` pixels along from the thumb's middle. */
		function alongThumb(scrollbar: Element, thumb: Element, shift: number) {
			const track = scrollbar.getBoundingClientRect();
			const rect = thumb.getBoundingClientRect();
			return {
				position: { x: rect.left - track.left + rect.width / 2 + shift, y: rect.height / 2 },
			};
		}

		it("updates LTR scroll position and pointer capture state", async () => {
			const { scrollbar, thumb, viewport } = await renderHorizontal("ltr");
			// The thumb holds the pointer for real, so its capture is only watched.
			const setPointerCapture = vi.spyOn(thumb.element(), "setPointerCapture");
			const releasePointerCapture = vi.spyOn(thumb.element(), "releasePointerCapture");

			await userEvent.hover(thumb);
			const press = await holdPointer();
			await userEvent.hover(scrollbar, alongThumb(scrollbar.element(), thumb.element(), 20));

			expect(setPointerCapture).toHaveBeenCalledTimes(1);
			await expect.poll(() => viewport.scrollLeft).toBeGreaterThan(0);
			await expect.element(scrollbar).toHaveAttribute("data-scrolling");

			await press.release();

			expect(releasePointerCapture).toHaveBeenCalled();
		});

		it("uses the negative RTL range and clears scrolling on pointer cancel", async () => {
			const { scrollbar, thumb, viewport } = await renderHorizontal("rtl");

			await userEvent.hover(thumb);
			const press = await holdPointer();
			await userEvent.hover(scrollbar, alongThumb(scrollbar.element(), thumb.element(), -20));

			await expect.poll(() => viewport.scrollLeft).toBeLessThan(0);
			await expect.element(scrollbar).toHaveAttribute("data-scrolling");
			expect(() => dispatch(thumb, "pointercancel", { pointerId: 1 })).not.toThrow();
			await expect.element(scrollbar).not.toHaveAttribute("data-scrolling");

			await press.release();
		});
	});

	it("clears scrolling state on pointer cancel without releasing stale capture", async () => {
		const screen = await render(ScrollAreaScrollbars, {
			rootProps: { style: "width: 200px; height: 200px" },
			viewportProps: FULL_VIEWPORT,
			contentStyle: "width: 200px; height: 1000px",
			scrollbars: [
				{
					props: { orientation: "vertical", "data-testid": "scrollbar", keepMounted: true },
					thumb: { "data-testid": "thumb" },
				},
			],
		});

		const viewport = screen.getByTestId("viewport").element();
		const scrollbar = screen.getByTestId("scrollbar");
		const thumb = screen.getByTestId("thumb").element();

		mockProperties(
			viewport,
			{ clientHeight: 200, scrollHeight: 1000, scrollTop: 0 },
			{ writable: ["scrollTop"] },
		);
		mockProperties(scrollbar.element(), { offsetHeight: 200 });
		mockProperties(thumb, {
			offsetHeight: 40,
			setPointerCapture: () => {},
			hasPointerCapture: () => false,
			releasePointerCapture: () => {
				throw new Error("releasePointerCapture should not be called");
			},
		});

		dispatch(thumb, "pointerdown", { button: 0, clientY: 0, pointerId: 1 });
		dispatch(thumb, "pointermove", { clientY: 20, pointerId: 1, buttons: 1 });

		await expect.element(scrollbar).toHaveAttribute("data-scrolling");

		expect(() => dispatch(thumb, "pointercancel", { pointerId: 1 })).not.toThrow();

		await expect.element(scrollbar).not.toHaveAttribute("data-scrolling");
	});

	it("ends a drag whose release was missed instead of scrolling on hover", async () => {
		const screen = await render(ScrollAreaScrollbars, {
			rootProps: { style: "width: 200px; height: 200px" },
			viewportProps: {
				"data-testid": "viewport",
				style: "width: 100%; height: 100%; scroll-snap-type: y mandatory",
			},
			contentStyle: "width: 200px; height: 1000px",
			scrollbars: [
				{
					props: {
						orientation: "vertical",
						keepMounted: true,
						style: "width: 10px; height: 200px",
					},
					thumb: { "data-testid": "thumb" },
				},
			],
		});

		const viewport = screen.getByTestId("viewport").element() as HTMLElement;
		const thumb = screen.getByTestId("thumb").element() as HTMLElement;
		await expect.poll(() => thumb.offsetHeight).toBeGreaterThan(0);

		// The missed-release scenario means no capture is ever in effect.
		mockProperties(thumb, { setPointerCapture: () => {}, hasPointerCapture: () => false });

		dispatch(thumb, "pointerdown", { button: 0, clientY: 0, pointerId: 1 });
		expect(viewport.style.scrollSnapType).toBe("none");

		dispatch(thumb, "pointermove", { clientY: 20, pointerId: 1, buttons: 1 });
		expect(viewport.scrollTop).toBeGreaterThan(0);
		const scrolled = viewport.scrollTop;

		// A different pointer hovering over the thumb must not end the active drag.
		dispatch(thumb, "pointermove", { clientY: 60, pointerId: 2, buttons: 0 });
		expect(viewport.scrollTop).toBe(scrolled);
		expect(viewport.style.scrollSnapType).toBe("none");

		dispatch(thumb, "pointermove", { clientY: 60, pointerId: 1, buttons: 1 });
		expect(viewport.scrollTop).toBeGreaterThan(scrolled);
		const continuedScroll = viewport.scrollTop;
		expect(thumb).toHaveAttribute("data-scrolling");

		// The release never arrived (e.g. pointer capture was lost mid-drag), so
		// the first buttonless move must end the drag rather than scroll. It must
		// clear the scrolling state immediately like a real release, not leave it
		// lingering until the scroll timeout fires.
		dispatch(thumb, "pointermove", { clientY: 100, pointerId: 1, buttons: 0 });
		expect(viewport.scrollTop).toBe(continuedScroll);
		expect(viewport.style.scrollSnapType).toBe("y mandatory");
		expect(thumb).not.toHaveAttribute("data-scrolling");

		dispatch(thumb, "pointermove", { clientY: 140, pointerId: 1, buttons: 0 });
		expect(viewport.scrollTop).toBe(continuedScroll);
	});

	it("clears horizontal scrolling state on pointer cancel", async () => {
		const screen = await render(ScrollAreaScrollbars, {
			rootProps: { style: "width: 200px; height: 200px" },
			viewportProps: FULL_VIEWPORT,
			contentStyle: "width: 1000px; height: 200px",
			scrollbars: [
				{
					props: { orientation: "horizontal", "data-testid": "scrollbar", keepMounted: true },
					thumb: { "data-testid": "thumb" },
				},
			],
		});

		const viewport = screen.getByTestId("viewport").element();
		const scrollbar = screen.getByTestId("scrollbar");
		const thumb = screen.getByTestId("thumb").element();

		mockProperties(
			viewport,
			{ clientWidth: 200, scrollWidth: 1000, scrollLeft: 0 },
			{ writable: ["scrollLeft"] },
		);
		mockProperties(scrollbar.element(), { offsetWidth: 200 });
		mockProperties(thumb, {
			offsetWidth: 40,
			setPointerCapture: () => {},
			hasPointerCapture: () => false,
			releasePointerCapture: () => {
				throw new Error("releasePointerCapture should not be called");
			},
		});

		dispatch(thumb, "pointerdown", { button: 0, clientX: 0, pointerId: 1 });
		dispatch(thumb, "pointermove", { clientX: 20, pointerId: 1, buttons: 1 });

		await expect.element(scrollbar).toHaveAttribute("data-scrolling");

		expect(() => dispatch(thumb, "pointercancel", { pointerId: 1 })).not.toThrow();

		await expect.element(scrollbar).not.toHaveAttribute("data-scrolling");
	});

	describe("scroll snap", () => {
		function defineThumbPointerCapture(thumb: HTMLElement) {
			let capturedId: number | null = null;
			mockProperties(thumb, {
				setPointerCapture: (pointerId: number) => {
					capturedId = pointerId;
				},
				hasPointerCapture: (pointerId: number) => pointerId === capturedId,
				releasePointerCapture: (pointerId: number) => {
					if (pointerId === capturedId) {
						capturedId = null;
					}
				},
			});
			return {
				dropCapture() {
					capturedId = null;
				},
			};
		}

		function renderWithSnap() {
			return render(ScrollAreaScrollbars, {
				rootProps: { style: "width: 200px; height: 200px" },
				viewportProps: {
					"data-testid": "viewport",
					style: "width: 100%; height: 100%; scroll-snap-type: y mandatory",
				},
				contentStyle: "width: 200px; height: 1000px",
				scrollbars: [
					{
						props: { orientation: "vertical", keepMounted: true },
						thumb: { "data-testid": "thumb" },
					},
				],
			});
		}

		it("disables viewport scroll snap while dragging and restores it on release", async () => {
			const screen = await renderWithSnap();

			const viewport = screen.getByTestId("viewport").element() as HTMLElement;
			const thumb = screen.getByTestId("thumb").element() as HTMLElement;
			defineThumbPointerCapture(thumb);

			dispatch(thumb, "pointerdown", { button: 0, clientY: 0, pointerId: 1 });
			expect(viewport.style.scrollSnapType).toBe("none");

			dispatch(thumb, "pointerup", { pointerId: 1 });
			expect(viewport.style.scrollSnapType).toBe("y mandatory");
		});

		it("restores viewport scroll snap on pointer cancel", async () => {
			const screen = await renderWithSnap();

			const viewport = screen.getByTestId("viewport").element() as HTMLElement;
			const thumb = screen.getByTestId("thumb").element() as HTMLElement;
			defineThumbPointerCapture(thumb);

			dispatch(thumb, "pointerdown", { button: 0, clientY: 0, pointerId: 1 });
			expect(viewport.style.scrollSnapType).toBe("none");

			dispatch(thumb, "pointercancel", { pointerId: 1 });
			expect(viewport.style.scrollSnapType).toBe("y mandatory");
		});

		it("ignores a second pointer while a drag is active", async () => {
			const screen = await renderWithSnap();

			const viewport = screen.getByTestId("viewport").element() as HTMLElement;
			const thumb = screen.getByTestId("thumb").element() as HTMLElement;
			defineThumbPointerCapture(thumb);

			dispatch(thumb, "pointerdown", { button: 0, clientY: 0, pointerId: 1 });
			dispatch(thumb, "pointerdown", { button: 0, clientY: 0, pointerId: 2 });
			expect(viewport.style.scrollSnapType).toBe("none");

			dispatch(thumb, "pointerup", { pointerId: 2 });
			expect(viewport.style.scrollSnapType).toBe("none");

			dispatch(thumb, "pointerup", { pointerId: 1 });
			expect(viewport.style.scrollSnapType).toBe("y mandatory");
		});

		it("lets a new pointer take over when capture was silently dropped", async () => {
			const screen = await renderWithSnap();

			const viewport = screen.getByTestId("viewport").element() as HTMLElement;
			const thumb = screen.getByTestId("thumb").element() as HTMLElement;
			const capture = defineThumbPointerCapture(thumb);

			dispatch(thumb, "pointerdown", { button: 0, clientY: 0, pointerId: 1 });
			expect(viewport.style.scrollSnapType).toBe("none");

			// The browser dropped capture without delivering `pointerup` or
			// `pointercancel`, and the contact's id never reappears (e.g. a lost
			// touch), so a new pointer must be able to take over the latched drag.
			capture.dropCapture();

			dispatch(thumb, "pointerdown", { button: 0, clientY: 0, pointerId: 2 });
			dispatch(thumb, "pointerup", { pointerId: 2 });
			expect(viewport.style.scrollSnapType).toBe("y mandatory");
		});

		it("ignores non-primary pointer presses", async () => {
			const screen = await renderWithSnap();

			const viewport = screen.getByTestId("viewport").element() as HTMLElement;
			const thumb = screen.getByTestId("thumb").element() as HTMLElement;
			const setPointerCapture = vi.fn();
			mockProperties(thumb, { setPointerCapture });

			dispatch(thumb, "pointerdown", { button: 2, clientY: 0, pointerId: 1 });

			expect(viewport.style.scrollSnapType).toBe("y mandatory");
			expect(setPointerCapture).not.toHaveBeenCalled();
		});
	});
});
