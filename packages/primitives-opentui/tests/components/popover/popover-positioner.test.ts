import type { ScrollBoxRenderable } from "@opentui/core";
import type { ComponentProps } from "svelte";
import { describe, expect, it } from "vitest";

import { drawPopover } from "../../kit/kit-popover.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";
import PopoverPlaced from "./fixtures/popover-placed.svelte";

/** The open popup on a 40 by 16 screen, against a trigger of 6 by 1 at 16, 4 unless `props` say otherwise. */
async function drawPlaced(
	props: ComponentProps<typeof PopoverPlaced> = {},
	size = { width: 40, height: 16 },
) {
	const popover = await drawScreen(PopoverPlaced, props, size);
	await popover.focus("trigger");
	await popover.press("Enter");
	return {
		...popover,
		at: () => popover.boxOf("popup").slice(0, 2),
		/** The side and the alignment the popup says it has. */
		place: () => popover.linesOf("place")?.[0],
	};
}

describe("Popover.Positioner", () => {
	it("puts the popup below the trigger, centered on it", async () => {
		const { boxOf, place } = await drawPlaced();
		expect(boxOf("popup")).toEqual([13, 5, 13, 2]);
		expect(place()).toBe("bottom center");
	});

	it.each([
		{ side: "top", align: "start", at: [16, 2] },
		{ side: "bottom", align: "end", at: [12, 5] },
		{ side: "left", align: "center", at: [5, 4] },
		{ side: "right", align: "start", at: [22, 4] },
	] as const)("puts it on the $side side, aligned with $align", async ({ side, align, at }) => {
		const placed = await drawPlaced({ positioner: { side, align } });
		expect(placed.at()).toEqual(at);
		expect(placed.place()).toBe(`${side} ${align}`);
	});

	it("moves it by `sideOffset` and `alignOffset`, each a number or a function of the sizes", async () => {
		const given = await drawPlaced({
			positioner: { align: "start", sideOffset: 2, alignOffset: 3 },
		});
		expect(given.at()).toEqual([19, 7]);
		const asked = await drawPlaced({
			positioner: {
				align: "start",
				sideOffset: ({ anchor }) => anchor.height,
				alignOffset: ({ anchor, side, align }) =>
					side === "bottom" && align === "start" ? anchor.width : 0,
			},
		});
		expect(asked.at()).toEqual([22, 6]);
	});

	it.each([
		{ side: "bottom", align: "start", at: [10, 5] },
		{ side: "inline-end", align: "start", at: [0, 4] },
	] as const)("mirrors $side and $align right to left", async ({ side, align, at }) => {
		const placed = await drawPlaced({ direction: "rtl", positioner: { side, align } });
		expect(placed.at()).toEqual(at);
		expect(placed.place()).toBe(`${side} ${align}`);
	});

	it("turns it to the other side, or shifts it, where the terminal ends", async () => {
		const turned = await drawPlaced({ top: 14 });
		expect(turned.at()).toEqual([14, 12]);
		expect(turned.place()).toBe("top center");
		const shifted = await drawPlaced({ left: 34 });
		expect(shifted.boxOf("popup")[0] + shifted.boxOf("popup")[2]).toBe(40);
		const padded = await drawPlaced({ left: 34, positioner: { collisionPadding: 1 } });
		expect(padded.boxOf("popup")[0] + padded.boxOf("popup")[2]).toBe(39);
	});

	it("leaves it on its side without room when `collisionAvoidance` says so, also once it changes", async () => {
		const { props, act, at } = await drawPlaced({ top: 14 });
		props.positioner = { collisionAvoidance: { side: "none" } };
		await act();
		expect(at()).toEqual([13, 15]);
	});

	it("puts it against another element with `anchor`, and back against the trigger without", async () => {
		const { props, act, at } = await drawPlaced({
			anchored: true,
			positioner: { align: "start" },
		});
		expect(at()).toEqual([2, 2]);
		props.anchored = false;
		await act();
		expect(at()).toEqual([16, 5]);
	});

	it("moves it along as its trigger moves or grows, as it grows itself, and with the terminal", async () => {
		const { setup, props, act, at, boxOf } = await drawPlaced({ positioner: { align: "end" } });
		props.top = 7;
		await act();
		expect(at()).toEqual([12, 8]);
		props.width = 12;
		await act();
		expect(at()).toEqual([18, 8]);
		props.note = "a longer line in it";
		await act();
		expect(at()).toEqual([9, 8]);
		await act(() => setup.resize(24, 10));
		const [x, y, width, height] = boxOf("popup");
		expect([x + width <= 24, y + height <= 10]).toEqual([true, true]);
	});

	it("leaves it where it is with `disableAnchorTracking`", async () => {
		const { props, act, at } = await drawPlaced({ positioner: { disableAnchorTracking: true } });
		props.top = 7;
		await act();
		expect(at()).toEqual([13, 5]);
	});

	it("moves it along with a list that scrolls, and says when the trigger is out of sight", async () => {
		const { find, act, at, linesOf } = await drawPlaced({ scrolls: true, top: 2 });
		expect(at()).toEqual([13, 3]);
		const list = find("list") as ScrollBoxRenderable;
		await act(() => list.scrollBy(1));
		expect(at()).toEqual([13, 2]);
		expect(linesOf("hidden")).toEqual(["in view"]);
		await act(() => list.scrollBy(3));
		expect(linesOf("hidden")).toEqual(["hidden"]);
	});

	it("is drawn nowhere before it is placed, nor where it was the last time", async () => {
		const { setup, click, press, props, act } = await drawScreen(
			PopoverPlaced,
			{ positioner: { side: "top" }, keepMounted: true },
			{ width: 40, height: 16 },
		);
		/** The rows the popup was drawn on. */
		const rows = new Set<number>();
		setup.renderer.on("frame", () => {
			const lines = setup.captureCharFrame().split("\n");
			rows.add(lines.findIndex((line) => line.includes("center")));
		});
		const drawnOn = () => [...rows].filter((row) => row !== -1);
		await click("trigger");
		expect(drawnOn()).toEqual([2]);
		await press("Escape");
		props.top = 9;
		await act();
		rows.clear();
		await click("trigger");
		expect(drawnOn()).toEqual([7]);
	});
});

describe("Popover.Arrow", () => {
	it("points at the trigger from past the popup's edge, on the other once it turned", async () => {
		const below = await drawPlaced({ arrow: true, positioner: { sideOffset: 1 } });
		expect(below.boxOf("arrow").slice(0, 2)).toEqual([19, 5]);
		expect(below.linesOf("arrow")).toEqual(["^"]);
		const above = await drawPlaced({ arrow: true, top: 14, positioner: { sideOffset: 1 } });
		expect(above.boxOf("arrow").slice(0, 2)).toEqual([19, 13]);
		expect(above.linesOf("arrow")).toEqual(["v"]);
	});

	it.each([
		{ side: "right", at: [22, 4] },
		{ side: "left", at: [15, 4] },
	] as const)("points from the $side side too", async ({ side, at }) => {
		const { boxOf } = await drawPlaced({ arrow: true, positioner: { side, sideOffset: 1 } });
		expect(boxOf("arrow").slice(0, 2)).toEqual(at);
	});

	it("follows the trigger when the popup had to shift", async () => {
		const { boxOf } = await drawPlaced({ arrow: true, left: 34, positioner: { sideOffset: 1 } });
		expect(boxOf("arrow")[0]).toBe(37);
	});

	it("says when `arrowPadding` keeps it from pointing at the trigger's middle", async () => {
		const { linesOf } = await drawPlaced({
			arrow: true,
			left: 0,
			width: 1,
			positioner: { sideOffset: 1, arrowPadding: 2 },
		});
		expect(linesOf("arrow")).toEqual(["x"]);
	});
});

describe("Popover.Portal", () => {
	it("draws the popup above all of the app, wherever the popover is in it", async () => {
		const { openByMouse, screen, shown } = await drawPopover({
			positioner: { sideOffset: 8 },
			popup: { backgroundColor: "black" },
		});
		expect(screen()[14]).toBe("After");
		await openByMouse();
		expect(shown()).toEqual(["Account", "Rename", "Done"]);
		expect(screen()[14]).not.toContain("After");
	});

	it("keeps the popup with `keepMounted`, hidden, out of reach of Tab and the mouse", async () => {
		const { find, shown, focus, press, focused, openByMouse, click, told } = await drawPopover({
			portal: { keepMounted: true },
		});
		const popup = find("popup");
		expect(popup).toBeDefined();
		expect(shown()).toBeNull();
		await focus("trigger Account");
		await press("Tab");
		expect(focused()).toBe("after");
		await openByMouse();
		expect(shown()).not.toBeNull();
		await click("close");
		expect(shown()).toBeNull();
		expect(find("popup")).toBe(popup);
		await click("page", 2);
		expect(told()).toEqual(["false:close-press"]);
	});
});

describe("Popover.Backdrop", () => {
	it("covers the whole screen, also once the terminal is resized, and goes with the popup", async () => {
		const { setup, act, openByMouse, press, boxOf, find } = await drawPopover({
			backdrop: { backgroundColor: "blue" },
		});
		await openByMouse();
		expect(boxOf("backdrop")).toEqual([0, 0, 50, 20]);
		await act(() => setup.resize(60, 12));
		expect(boxOf("backdrop")).toEqual([0, 0, 60, 12]);
		await press("Escape");
		expect(find("backdrop")).toBeUndefined();
	});

	it("takes a press beside the popup, which closes the popover and reaches nothing below", async () => {
		const { openByMouse, click, shown, told } = await drawPopover({ backdrop: {} });
		await openByMouse();
		await click("after");
		expect(shown()).toBeNull();
		expect(told()).toEqual(["false:outside-press"]);
	});
});
