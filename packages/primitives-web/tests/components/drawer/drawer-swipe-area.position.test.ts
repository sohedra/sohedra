// A swipe on Drawer.SwipeArea inside a scroll container: which gesture is the container's scroll and
// which the swipe, from each of its edges, whatever its direction and zoom.

import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import { createTouch, fireTouch } from "../../kit/kit-swipe.js";
import DrawerSwipeAreaCase from "./fixtures/drawer-swipe-area-case.svelte";

type Point = { x: number; y: number };

describe("Drawer.SwipeArea in a scroll container", () => {
	const touchesAt = (target: Element, clientX: number, clientY: number) => ({
		touches: [createTouch(target, { clientX, clientY })],
	});

	/** A touch on the swipe area: a start at the first point, then a move to each later one. */
	function touchDrag(points: readonly (readonly [number, number])[]) {
		const swipeArea = page.getByTestId("swipe-area").element();
		const [start, ...moves] = points;
		const [startX, startY] = start!;
		fireTouch("touchstart", swipeArea, touchesAt(swipeArea, startX, startY));
		for (const [x, y] of moves) {
			fireTouch("touchmove", swipeArea, touchesAt(swipeArea, x, y));
		}
		return swipeArea;
	}

	describe("touch arbitration", () => {
		it("starts a swipe over a cross-axis scroller once the swipe axis passes the slop", async () => {
			await render(DrawerSwipeAreaCase, {
				withPopup: false,
				scroller: "x",
				swipeDirection: "down",
				swipeAreaStyle: "height: 200px",
			});

			const swipeArea = touchDrag([
				[100, 100],
				[101, 103],
			]);
			expect(swipeArea).not.toHaveAttribute("data-swiping");

			fireTouch("touchmove", swipeArea, touchesAt(swipeArea, 101, 120));
			expect(swipeArea).toHaveAttribute("data-swiping", "");
		});

		it("does not start a swipe when a cross-axis drag over a cross-axis scroller wins the gesture", async () => {
			await render(DrawerSwipeAreaCase, {
				withPopup: false,
				scroller: "x",
				swipeDirection: "down",
				swipeAreaStyle: "height: 200px",
			});

			const swipeArea = touchDrag([
				[100, 100],
				[120, 101],
				[140, 130],
			]);

			expect(swipeArea).not.toHaveAttribute("data-swiping");
		});

		it("starts the swipe from the start edge of a same-axis scroller on a move toward it", async () => {
			await render(DrawerSwipeAreaCase, {
				withPopup: false,
				scroller: "y",
				swipeDirection: "down",
				swipeAreaStyle: "height: 200px",
			});
			expect(page.getByTestId("scroll").element().scrollTop).toBe(0);

			const swipeArea = touchDrag([[100, 100]]);
			expect(swipeArea).not.toHaveAttribute("data-swiping");

			fireTouch("touchmove", swipeArea, touchesAt(swipeArea, 100, 130));
			expect(swipeArea).toHaveAttribute("data-swiping", "");
		});

		it("does not start the swipe over a same-axis scroller away from its start edge", async () => {
			await render(DrawerSwipeAreaCase, {
				withPopup: false,
				scroller: "y",
				swipeDirection: "down",
				swipeAreaStyle: "height: 200px",
			});
			const scroll = page.getByTestId("scroll").element();
			scroll.scrollTop = 50;
			expect(scroll.scrollTop).toBe(50);

			const swipeArea = touchDrag([
				[100, 100],
				[100, 130],
				[100, 160],
			]);

			expect(swipeArea).not.toHaveAttribute("data-swiping");
		});
	});

	it.each([true, false])(
		"opens on a single touch move flick inside a cross-axis scroll container (cancelable: %s)",
		async (cancelable) => {
			await render(DrawerSwipeAreaCase, {
				withPopup: false,
				scroller: "x",
				swipeAreaStyle: "height: 200px",
			});
			const scroll = page.getByTestId("scroll").element();
			expect(scroll.scrollWidth).toBeGreaterThan(scroll.clientWidth);

			const swipeArea = touchDrag([[10, 120]]);
			fireTouch("touchmove", swipeArea, { ...touchesAt(swipeArea, 10, 40), cancelable });
			fireTouch("touchend", swipeArea, {
				touches: [],
				changedTouches: [createTouch(swipeArea, { clientX: 10, clientY: 40 })],
			});
			await Promise.resolve();

			expect(swipeArea).toHaveAttribute("data-open", "");
		},
	);

	/** A touch flick from `from` to `to`, all its travel in one move a frame after the press. */
	async function flick(from: Point, to: Point) {
		const swipeArea = page.getByTestId("swipe-area").element();
		fireTouch("touchstart", swipeArea, { ...touchesAt(swipeArea, from.x, from.y), timeStamp: 1 });
		fireTouch("touchmove", swipeArea, { ...touchesAt(swipeArea, to.x, to.y), timeStamp: 17 });
		fireTouch("touchend", swipeArea, {
			touches: [],
			changedTouches: [createTouch(swipeArea, { clientX: to.x, clientY: to.y })],
			timeStamp: 33,
		});
		await Promise.resolve();
		return swipeArea;
	}

	it.each(["x", "y"] as const)(
		"opens on a short flick whose only move starts the swipe (scroller: %s)",
		async (scroller) => {
			await render(DrawerSwipeAreaCase, {
				withPopup: false,
				scroller,
				swipeAreaStyle: "height: 200px",
			});
			const scroll = page.getByTestId("scroll").element();
			scroll.scrollTop = scroll.scrollHeight;

			expect(await flick({ x: 100, y: 150 }, { x: 100, y: 130 })).toHaveAttribute("data-open", "");
		},
	);

	const reversed = "display: flex; flex-direction: row-reverse";
	it.each<{
		name: string;
		dir: "ltr" | "rtl";
		style?: string;
		width?: number;
		scrollLeft: number;
		tolerance?: number;
		dx: 20 | -20;
		open: boolean;
	}>([
		{ name: "opens from the left edge", dir: "rtl", scrollLeft: -800, dx: 20, open: true },
		{
			name: "opens from the left edge with fractional content",
			dir: "rtl",
			width: 999.5,
			scrollLeft: -800,
			tolerance: 1,
			dx: 20,
			open: true,
		},
		{ name: "opens from the right edge", dir: "rtl", scrollLeft: 0, dx: -20, open: true },
		{
			name: "stays closed at the opposite edge with 1px of overflow",
			dir: "rtl",
			width: 201,
			scrollLeft: 0,
			dx: 20,
			open: false,
		},
		{ name: "stays closed midway", dir: "rtl", scrollLeft: -400, dx: 20, open: false },
		{
			name: "opens at the left edge of a reversed row",
			dir: "rtl",
			style: reversed,
			scrollLeft: 0,
			dx: 20,
			open: true,
		},
		{
			// Chromium reports an 800px range but stops `scrollLeft` at about 798.4px.
			name: "opens at the right edge of a reversed row at a fractional zoom",
			dir: "rtl",
			style: `${reversed}; zoom: 1.25; width: 200.4px`,
			width: 999.5,
			scrollLeft: 800,
			tolerance: 2,
			dx: -20,
			open: true,
		},
		{
			name: "stays closed 2px before the right edge of a reversed row",
			dir: "rtl",
			style: reversed,
			scrollLeft: 798,
			dx: -20,
			open: false,
		},
		{
			name: "opens at the right edge of a reversed row",
			dir: "ltr",
			style: reversed,
			scrollLeft: 0,
			dx: -20,
			open: true,
		},
		{
			name: "stays closed midway through a reversed row",
			dir: "ltr",
			style: reversed,
			scrollLeft: -400,
			dx: 20,
			open: false,
		},
	])(
		"$name of a scroll container with dir=$dir",
		async ({ dir, style, width, scrollLeft, tolerance = 0, dx, open }) => {
			await render(DrawerSwipeAreaCase, {
				withPopup: false,
				rootProps: { swipeDirection: dx > 0 ? "left" : "right" },
				scroller: "x",
				scrollerDir: dir,
				scrollerStyle: style,
				scrollWidth: width,
				swipeAreaStyle: "height: 200px",
			});
			const scroll = page.getByTestId("scroll").element();
			scroll.scrollLeft = scrollLeft;
			expect(Math.abs(scroll.scrollLeft - scrollLeft)).toBeLessThanOrEqual(tolerance);

			const swipeArea = await flick({ x: 100, y: 100 }, { x: 100 + dx, y: 100 });
			expect(swipeArea.hasAttribute("data-open")).toBe(open);
		},
	);
});
