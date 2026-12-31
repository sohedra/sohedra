// A swipe on Drawer.Viewport: a touch from outside the popup, scroll edges, a drag claimed by the
// swipe, the snap point a release lands on, and cleanup when the popup unmounts mid-swipe.

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { firePointer, createTouch, createTouchEvent, fireTouch } from "../../kit/kit-swipe.js";
import DrawerViewportCase from "./fixtures/drawer-viewport-case.svelte";

function pointAt(resolve: (x: number, y: number) => Element | null) {
	const original = document.elementFromPoint;
	document.elementFromPoint = resolve;
	return () => {
		document.elementFromPoint = original;
	};
}

function defineSize(element: HTMLElement, sizes: Record<string, number>) {
	for (const [name, value] of Object.entries(sizes)) {
		Object.defineProperty(element, name, { value, configurable: true });
	}
}

const touchAt = (target: Element, clientX: number, clientY: number) => ({
	touches: [createTouch(target, { clientX, clientY })],
});
const liftAt = (target: Element, clientX: number, clientY: number) => ({
	touches: [],
	changedTouches: [createTouch(target, { clientX, clientY })],
});

describe("Drawer.Viewport", () => {
	describe("touch that starts outside the popup", () => {
		async function start() {
			const onOpenChange = vi.fn();
			await render(DrawerViewportCase, { content: "content", onOpenChange });
			const viewport = page.getByTestId("viewport").element();
			const popup = page.getByTestId("popup").element() as HTMLElement;
			defineSize(popup, { offsetHeight: 200 });
			const restore = pointAt((_x, y) => (y < 100 ? viewport : popup));
			// Fixed times: the release's velocity doesn't depend on how fast the browser runs.
			fireTouch("touchstart", viewport, { ...touchAt(viewport, 0, 0), timeStamp: 1000 });
			fireTouch("touchmove", viewport, { ...touchAt(viewport, 0, 120), timeStamp: 1016 });
			return { viewport, popup, onOpenChange, restore };
		}

		it("does not jump when touch starts outside the popup and then enters it", async () => {
			const { popup, restore } = await start();
			try {
				expect(page.getByTestId("backdrop").element() as HTMLElement).toHaveAttribute(
					"data-swiping",
					"",
				);
				expect(Number.parseFloat(popup.style.getPropertyValue("--drawer-swipe-movement-y"))).toBe(
					0,
				);
			} finally {
				restore();
			}
		});

		it("dismisses when touch starts outside the popup, then continues swiping down inside it", async () => {
			const { viewport, onOpenChange, restore } = await start();
			try {
				fireTouch("touchmove", viewport, { ...touchAt(viewport, 0, 170), timeStamp: 1032 });
				fireTouch("touchend", viewport, { ...liftAt(viewport, 0, 170), timeStamp: 1048 });
			} finally {
				restore();
			}
			expect(onOpenChange).toHaveBeenCalledWith(
				false,
				expect.objectContaining({ reason: "swipe" }),
			);
		});
	});

	describe("scroll edges", () => {
		it("does not start an opposite-direction swipe from scroll bottom for down drawers with snap points", async () => {
			await render(DrawerViewportCase, {
				content: "scroll-y",
				rootProps: { snapPoints: ["100px", 1] },
			});
			const scroll = page.getByTestId("scroll").element() as HTMLElement;
			defineSize(scroll, { scrollHeight: 120, clientHeight: 40 });
			scroll.scrollTop = 80;
			fireTouch("touchstart", scroll, touchAt(scroll, 0, 40));
			expect(fireTouch("touchmove", scroll, touchAt(scroll, 0, 20))).toBe(true);
			expect(page.getByTestId("backdrop").element() as HTMLElement).not.toHaveAttribute(
				"data-swiping",
			);
		});

		it("does not start an opposite-direction swipe from scroll right edge for right drawers", async () => {
			await render(DrawerViewportCase, {
				content: "scroll-x",
				rootProps: { swipeDirection: "right" },
			});
			const scroll = page.getByTestId("scroll").element() as HTMLElement;
			defineSize(scroll, { scrollWidth: 120, clientWidth: 40 });
			scroll.scrollLeft = 80;
			fireTouch("touchstart", scroll, touchAt(scroll, 40, 0));
			expect(fireTouch("touchmove", scroll, touchAt(scroll, 20, 0))).toBe(true);
			expect(page.getByTestId("backdrop").element() as HTMLElement).not.toHaveAttribute(
				"data-swiping",
			);
		});

		it("starts swipe-to-dismiss after a scrollable container reaches the dismiss edge", async () => {
			await render(DrawerViewportCase, { content: "scroll-y" });
			const scroll = page.getByTestId("scroll").element() as HTMLElement;
			defineSize(scroll, { scrollHeight: 120, clientHeight: 40 });
			scroll.scrollTop = 30;
			const restore = pointAt(() => scroll);
			try {
				fireTouch("touchstart", scroll, touchAt(scroll, 0, 30));
				expect(fireTouch("touchmove", scroll, touchAt(scroll, 0, 40))).toBe(true);
				expect(page.getByTestId("backdrop").element() as HTMLElement).not.toHaveAttribute(
					"data-swiping",
				);
				scroll.scrollTop = 0;
				expect(fireTouch("touchmove", scroll, touchAt(scroll, 0, 50))).toBe(false);
				expect(page.getByTestId("backdrop").element()).toHaveAttribute("data-swiping", "");
			} finally {
				restore();
			}
		});

		it("dismisses on a flick from a scroll edge after the finger rested", async () => {
			const onOpenChange = vi.fn();
			await render(DrawerViewportCase, { content: "scroll-y", onOpenChange });
			const scroll = page.getByTestId("scroll").element() as HTMLElement;
			defineSize(scroll, { scrollHeight: 120, clientHeight: 40 });
			defineSize(page.getByTestId("popup").element() as HTMLElement, { offsetHeight: 200 });
			const restore = pointAt(() => scroll);
			try {
				fireTouch("touchstart", scroll, { ...touchAt(scroll, 0, 0), timeStamp: 1000 });
				fireTouch("touchmove", scroll, { ...touchAt(scroll, 0, 50), timeStamp: 1200 });
				fireTouch("touchend", scroll, { ...liftAt(scroll, 0, 50), timeStamp: 1216 });
			} finally {
				restore();
			}
			expect(onOpenChange).toHaveBeenCalledWith(
				false,
				expect.objectContaining({ reason: "swipe" }),
			);
		});

		it.each([
			[
				"a bottom-edge scroll container with a touch swipe up",
				"up",
				"scroll-y",
				80,
				[0, 140],
				[0, 0],
			],
			[
				"a left-edge horizontal scroll container with a touch swipe right",
				"right",
				"scroll-x",
				0,
				[0, 0],
				[140, 0],
			],
			[
				"a right-edge horizontal scroll container with a touch swipe left",
				"left",
				"scroll-x",
				80,
				[140, 0],
				[0, 0],
			],
		] as const)("dismisses from %s", async (_name, direction, content, offset, from, to) => {
			const onOpenChange = vi.fn();
			await render(DrawerViewportCase, {
				content,
				onOpenChange,
				rootProps: { swipeDirection: direction },
			});
			const scroll = page.getByTestId("scroll").element() as HTMLElement;
			const popup = page.getByTestId("popup").element() as HTMLElement;
			if (content === "scroll-y") {
				defineSize(scroll, { scrollHeight: 120, clientHeight: 40 });
				scroll.scrollTop = offset;
				defineSize(popup, { offsetHeight: 200 });
			} else {
				defineSize(scroll, { scrollWidth: 120, clientWidth: 40 });
				scroll.scrollLeft = offset;
				defineSize(popup, { offsetWidth: 200 });
			}
			const restore = pointAt(() => scroll);
			try {
				fireTouch("touchstart", scroll, touchAt(scroll, from[0], from[1]));
				fireTouch("touchmove", scroll, touchAt(scroll, to[0], to[1]));
				expect(page.getByTestId("backdrop").element() as HTMLElement).toHaveAttribute(
					"data-swiping",
					"",
				);
				fireTouch("touchend", scroll, liftAt(scroll, to[0], to[1]));
			} finally {
				restore();
			}
			expect(onOpenChange).toHaveBeenCalledWith(
				false,
				expect.objectContaining({ reason: "swipe" }),
			);
		});

		it("allows horizontal swipe dismiss from a vertical scroll container", async () => {
			await render(DrawerViewportCase, {
				content: "scroll-y",
				rootProps: { swipeDirection: "right" },
			});
			const scroll = page.getByTestId("scroll").element() as HTMLElement;
			defineSize(scroll, { scrollHeight: 120, clientHeight: 40 });
			scroll.scrollTop = 20;
			const restore = pointAt(() => scroll);
			try {
				fireTouch("touchstart", scroll, touchAt(scroll, 0, 20));
				fireTouch("touchmove", scroll, touchAt(scroll, 20, 20));
				expect(page.getByTestId("backdrop").element() as HTMLElement).toHaveAttribute(
					"data-swiping",
					"",
				);
			} finally {
				restore();
			}
		});
	});

	describe("claimed drags", () => {
		async function renderRight() {
			await render(DrawerViewportCase, {
				content: "scroll-y",
				rootProps: { swipeDirection: "right" },
			});
			const scroll = page.getByTestId("scroll").element() as HTMLElement;
			defineSize(scroll, { scrollHeight: 120, clientHeight: 40 });
			return { scroll, popup: page.getByTestId("popup").element() as HTMLElement };
		}

		it("keeps tracking the finger when a claimed drag returns inside the slop", async () => {
			const { scroll, popup } = await renderRight();
			const restore = pointAt(() => scroll);
			try {
				fireTouch("touchstart", scroll, touchAt(scroll, 100, 100));
				fireTouch("touchmove", scroll, touchAt(scroll, 120, 100));
				fireTouch("touchmove", scroll, touchAt(scroll, 150, 100));
				expect(popup.style.getPropertyValue("--drawer-swipe-movement-x")).toBe("30px");
				// The slop is measured from the touch's start: a claimed drag isn't re-arbitrated.
				expect(fireTouch("touchmove", scroll, touchAt(scroll, 103, 100))).toBe(false);
				expect(
					Number.parseFloat(popup.style.getPropertyValue("--drawer-swipe-movement-x")),
				).toBeLessThan(0);
				fireTouch("touchend", scroll, liftAt(scroll, 103, 100));
			} finally {
				restore();
			}
		});

		it("keeps driving a claimed drag through a non-cancelable touchmove", async () => {
			const { scroll, popup } = await renderRight();
			const restore = pointAt(() => scroll);
			try {
				fireTouch("touchstart", scroll, touchAt(scroll, 100, 100));
				fireTouch("touchmove", scroll, touchAt(scroll, 150, 100));
				fireTouch("touchmove", scroll, touchAt(scroll, 200, 100));
				expect(popup.style.getPropertyValue("--drawer-swipe-movement-x")).toBe("50px");
				// Once the drawer's axis owns the gesture, a non-cancelable move isn't a native scroll.
				fireTouch("touchmove", scroll, { ...touchAt(scroll, 250, 100), cancelable: false });
				expect(popup.style.getPropertyValue("--drawer-swipe-movement-x")).toBe("100px");
				expect(fireTouch("touchmove", scroll, touchAt(scroll, 300, 100))).toBe(false);
				expect(popup.style.getPropertyValue("--drawer-swipe-movement-x")).toBe("150px");
				fireTouch("touchend", scroll, liftAt(scroll, 300, 100));
			} finally {
				restore();
			}
		});

		it("keeps a claimed scroll-edge swipe moving through non-cancelable events", async () => {
			const onParentTouchMove = vi.fn();
			document.body.addEventListener("touchmove", onParentTouchMove);
			try {
				await render(DrawerViewportCase, { content: "scroll-y" });
				const scroll = page.getByTestId("scroll").element() as HTMLElement;
				defineSize(scroll, { clientHeight: 100, scrollHeight: 300 });
				scroll.scrollTop = 0;
				fireTouch("touchstart", scroll, touchAt(scroll, 0, 100));
				fireTouch("touchmove", scroll, touchAt(scroll, 0, 120));
				onParentTouchMove.mockClear();
				const move = createTouchEvent("touchmove", {
					...touchAt(scroll, 0, 130),
					cancelable: false,
				});
				expect(scroll.dispatchEvent(move)).toBe(true);
				await settle();
				expect(onParentTouchMove).not.toHaveBeenCalled();
				expect(fireTouch("touchmove", scroll, touchAt(scroll, 0, 140))).toBe(false);
			} finally {
				document.body.removeEventListener("touchmove", onParentTouchMove);
			}
		});
	});

	describe("snap point releases", () => {
		const SIZES = {
			viewportStyle: "height: 400px",
			popupStyle: "height: 300px; box-sizing: border-box",
		};
		const steps = (points: [number, number, number][]) => points;

		async function release(
			rootProps: Record<string, unknown>,
			points: [x: number, y: number, time: number][],
			endTime: number,
		) {
			const onOpenChange = vi.fn();
			const onSnapPointChange = vi.fn();
			await render(DrawerViewportCase, {
				content: "content",
				...SIZES,
				onOpenChange,
				rootProps: { swipeDirection: "down", onSnapPointChange, ...rootProps },
			});
			const viewport = page.getByTestId("viewport").element() as HTMLElement;
			const popup = page.getByTestId("popup").element();
			const restore = pointAt(() => popup);
			try {
				const init = { pointerId: 1, pointerType: "mouse", buttons: 1 };
				const [start, ...moves] = points;
				const [x0, y0, t0] = start!;
				firePointer(viewport, "pointerdown", {
					...init,
					button: 0,
					clientX: x0,
					clientY: y0,
					timeStamp: t0,
				});
				for (const [x, y, t] of moves) {
					firePointer(viewport, "pointermove", { ...init, clientX: x, clientY: y, timeStamp: t });
				}
				const [xEnd, yEnd] = moves.at(-1)!;
				firePointer(viewport, "pointerup", {
					...init,
					button: 0,
					buttons: 0,
					clientX: xEnd,
					clientY: yEnd,
					timeStamp: endTime,
				});
			} finally {
				restore();
			}
			return { onOpenChange, onSnapPointChange, popup };
		}

		it("does not dismiss from a fast swipe that was never attributed to the snap point axis", async () => {
			// A mostly horizontal flick whose last samples carry fast downward velocity.
			const { onOpenChange, onSnapPointChange, popup } = await release(
				{ snapPoints: ["200px", "100px"] },
				steps([
					[100, 10, 1000],
					[120, 12, 1050],
					[200, 20, 1100],
					[240, 55, 1120],
				]),
				1130,
			);
			expect(onOpenChange).not.toHaveBeenCalled();
			expect(onSnapPointChange).not.toHaveBeenCalledWith(null, expect.anything());
			expect(onSnapPointChange).toHaveBeenCalledWith("100px", expect.anything());
			expect(popup).not.toHaveAttribute("data-ending-style");
			expect(popup).not.toHaveAttribute("data-swipe-dismiss");
		});

		it.each([false, true])(
			"settles on the nearest snap point when an unattributed drag ends past the last snap point (sequential: %s)",
			async (sequential) => {
				const { onOpenChange, onSnapPointChange, popup } = await release(
					{
						snapPoints: ["200px", "100px"],
						defaultSnapPoint: "100px",
						snapToSequentialPoints: sequential,
					},
					steps([
						[100, 100, 1000],
						[200, 120, 1100],
						[300, 170, 1400],
						[400, 190, 1900],
					]),
					1950,
				);
				expect(onOpenChange).not.toHaveBeenCalled();
				expect(onSnapPointChange).not.toHaveBeenCalledWith(null, expect.anything());
				expect(onSnapPointChange).toHaveBeenCalledWith("100px", expect.anything());
				expect(popup).not.toHaveAttribute("data-ending-style");
			},
		);

		it("does not start swipe dismissal when closing the snap point is canceled", async () => {
			const onSnapPointChange = vi.fn((next: unknown, details: { cancel(): void }) => {
				if (next === null) {
					details.cancel();
				}
			});
			const onOpenChange = vi.fn();
			await render(DrawerViewportCase, {
				content: "content",
				...SIZES,
				onOpenChange,
				rootProps: {
					swipeDirection: "down",
					defaultSnapPoint: "100px",
					snapPoints: ["100px", "200px"],
					snapToSequentialPoints: true,
					onSnapPointChange,
				},
			});
			const viewport = page.getByTestId("viewport").element();
			const popup = page.getByTestId("popup").element();
			const changed: string[] = [];
			const observer = new MutationObserver((records) =>
				records.forEach((record) => record.attributeName && changed.push(record.attributeName)),
			);
			observer.observe(popup, {
				attributeFilter: ["data-ending-style", "data-swipe-dismiss"],
				attributes: true,
			});
			const restore = pointAt(() => popup);
			try {
				const init = { pointerId: 1, pointerType: "mouse", buttons: 1, clientX: 100 };
				firePointer(viewport, "pointerdown", { ...init, button: 0, clientY: 10, timeStamp: 1000 });
				firePointer(viewport, "pointermove", { ...init, clientY: 30, timeStamp: 1050 });
				firePointer(viewport, "pointermove", { ...init, clientY: 80, timeStamp: 1100 });
				firePointer(viewport, "pointerup", {
					...init,
					button: 0,
					buttons: 0,
					clientY: 100,
					timeStamp: 1120,
				});
			} finally {
				restore();
				observer.disconnect();
			}
			expect(onSnapPointChange).toHaveBeenCalledWith(null, expect.anything());
			expect(onOpenChange).not.toHaveBeenCalled();
			expect(changed).toEqual([]);
			expect(popup).not.toHaveAttribute("data-ending-style");
			expect(popup).not.toHaveAttribute("data-swipe-dismiss");
		});

		it("falls back to regular dismissal when all snap points are invalid", async () => {
			const onOpenChange = vi.fn();
			await render(DrawerViewportCase, {
				content: "content",
				onOpenChange,
				popupStyle: "height: 200px; box-sizing: border-box",
				rootProps: { snapPoints: ["50%"] },
			});
			const viewport = page.getByTestId("viewport").element();
			const restore = pointAt(() => page.getByTestId("popup").element());
			try {
				const init = { button: 0, buttons: 1, pointerId: 1, pointerType: "mouse", clientX: 0 };
				dispatch(viewport, "pointerdown", { ...init, clientY: 0 });
				dispatch(viewport, "pointermove", { ...init, clientY: 1 });
				dispatch(viewport, "pointermove", { ...init, clientY: 140 });
				dispatch(viewport, "pointerup", { ...init, buttons: 0, clientY: 140 });
			} finally {
				restore();
			}
			expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());
		});
	});

	it("keeps damped snap-point styles when a duplicate-coordinate pointermove arrives", async () => {
		await render(DrawerViewportCase, {
			content: "content",
			rootProps: { snapPoints: ["100px", 1] },
		});
		const viewport = page.getByTestId("viewport").element();
		const popup = page.getByTestId("popup").element();
		const restore = pointAt(() => popup);
		try {
			const init = { button: 0, buttons: 1, pointerId: 1, pointerType: "mouse" };
			dispatch(viewport, "pointerdown", { ...init, clientX: 0, clientY: 100 });
			// The first move only re-anchors the drag.
			dispatch(viewport, "pointermove", { ...init, clientX: 0, clientY: 100 });
			dispatch(viewport, "pointermove", { ...init, clientX: 0, clientY: 0 });
			expect(popup.style.transform).toBe("");
			const damped = popup.style.getPropertyValue("--drawer-swipe-movement-y");
			expect(damped).toBe("-10px");
			// A cursor pinned at a screen edge repeats its coordinates: no undamped transform comes back.
			dispatch(viewport, "pointermove", { ...init, clientX: 0, clientY: 0 });
			expect(popup.style.transform).toBe("");
			expect(popup.style.getPropertyValue("--drawer-swipe-movement-y")).toBe(damped);
			// Horizontal jitter leaves the vertical offset unchanged.
			dispatch(viewport, "pointermove", { ...init, clientX: 5, clientY: 0 });
			expect(popup.style.transform).toBe("");
			expect(popup.style.getPropertyValue("--drawer-swipe-movement-y")).toBe(damped);
		} finally {
			restore();
		}
	});

	it("cleans up when the popup unmounts during an active swipe", async () => {
		const onOpenChange = vi.fn();
		const screen = await render(DrawerViewportCase, {
			content: "content",
			onOpenChange,
			rootProps: { snapPoints: ["100px", "200px"], swipeDirection: "down" },
		});
		const viewport = page.getByTestId("viewport").element();
		const restore = pointAt(() => page.getByTestId("popup").element());
		try {
			const init = { button: 0, buttons: 1, pointerId: 1, pointerType: "mouse", clientX: 0 };
			dispatch(viewport, "pointerdown", { ...init, clientY: 0 });
			dispatch(viewport, "pointermove", { ...init, clientY: 20 });
			expect(page.getByTestId("backdrop").element()).toHaveAttribute("data-swiping", "");
			await screen.rerender({ showPopup: false });
			dispatch(viewport, "pointermove", { ...init, clientY: 30 });
			expect(page.getByTestId("backdrop").element()).toHaveAttribute("data-swiping", "");
			dispatch(viewport, "pointerup", { ...init, buttons: 0, clientY: 30 });
		} finally {
			restore();
		}
		expect(page.getByTestId("backdrop").element()).not.toHaveAttribute("data-swiping");
		expect(onOpenChange).not.toHaveBeenCalled();
	});
});
