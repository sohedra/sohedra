import type { ComponentProps } from "svelte";
import { describe, expect, it } from "vitest";

import { drawMenu } from "../../kit/kit-menu.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";
import MenuPlaced from "./fixtures/menu-placed.svelte";

/** The open popup on a 40 by 16 screen, against a trigger of 6 by 1 at 16, 4 unless `props` say otherwise. */
async function drawPlaced(
	props: ComponentProps<typeof MenuPlaced> = {},
	size = { width: 40, height: 16 },
) {
	const menu = await drawScreen(MenuPlaced, props, size);
	await menu.focus("trigger");
	await menu.press("Down");
	return {
		...menu,
		at: (id = "popup") => menu.boxOf(id).slice(0, 2),
		/** The side the popup says it is on. */
		side: () => menu.linesOf("place")?.[0],
	};
}

describe("Menu.Positioner", () => {
	it("puts the popup below the trigger, centered on it", async () => {
		const { boxOf, side } = await drawPlaced();
		expect(boxOf("popup")).toEqual([15, 5, 8, 3]);
		expect(side()).toBe("bottom");
	});

	it.each([
		{ side: "top", align: "start", at: [16, 1] },
		{ side: "bottom", align: "end", at: [14, 5] },
		{ side: "left", align: "center", at: [8, 3] },
		{ side: "right", align: "start", at: [22, 4] },
	] as const)("puts it on the $side side, aligned with $align", async ({ side, align, at }) => {
		const placed = await drawPlaced({ positioner: { side, align } });
		expect(placed.at()).toEqual(at);
		expect(placed.side()).toBe(side);
	});

	it("moves it by `sideOffset` and `alignOffset`", async () => {
		const { at } = await drawPlaced({
			positioner: { align: "start", sideOffset: 2, alignOffset: 3 },
		});
		expect(at()).toEqual([19, 7]);
	});

	it.each([
		{ side: "bottom", align: "start", at: [14, 5] },
		{ side: "inline-end", align: "start", at: [8, 4] },
	] as const)("mirrors $side and $align right to left", async ({ side, align, at }) => {
		const placed = await drawPlaced({ direction: "rtl", positioner: { side, align } });
		expect(placed.at()).toEqual(at);
	});

	it("turns it to the other side without room, `collisionPadding` away from the edge", async () => {
		const { at, side } = await drawPlaced({ top: 14 });
		expect(at()).toEqual([15, 11]);
		expect(side()).toBe("top");
		const padded = await drawPlaced({
			left: 34,
			positioner: { align: "start", collisionPadding: 1 },
		});
		expect(padded.at()).toEqual([31, 5]);
	});

	it("leaves it on its side without room when `collisionAvoidance` says so", async () => {
		const { at } = await drawPlaced({
			top: 14,
			positioner: { collisionAvoidance: { side: "none" } },
		});
		expect(at()).toEqual([15, 15]);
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

	it("moves it along as its trigger moves or grows, and as the terminal is resized", async () => {
		const { setup, props, act, at, boxOf } = await drawPlaced({ positioner: { align: "end" } });
		props.top = 7;
		await act();
		expect(at()).toEqual([14, 8]);
		props.width = 12;
		await act();
		expect(at()).toEqual([20, 8]);
		await act(() => setup.resize(24, 10));
		const [x, y, width, height] = boxOf("popup");
		expect([x + width <= 24, y + height <= 10]).toEqual([true, true]);
	});

	it("leaves it where it is with `disableAnchorTracking`", async () => {
		const { props, act, at } = await drawPlaced({ positioner: { disableAnchorTracking: true } });
		props.top = 7;
		await act();
		expect(at()).toEqual([15, 5]);
	});

	describe("of a submenu", () => {
		it("puts it beside its trigger, from the trigger's row down", async () => {
			const { press, at, boxOf } = await drawPlaced({ left: 2 });
			await press("End");
			await press("Right");
			const [x, y, width] = boxOf("item more");
			expect(at("popup more")).toEqual([x + width, y]);
		});

		it("puts it on the other side when the screen ends there, and right to left", async () => {
			const { press, boxOf } = await drawPlaced({ left: 34, positioner: { align: "end" } });
			await press("End");
			await press("Right");
			const [x, y, width] = boxOf("popup more");
			expect([x + width, y]).toEqual(boxOf("item more").slice(0, 2));
			const rtl = await drawPlaced({ direction: "rtl" });
			await rtl.press("End");
			await rtl.press("Left");
			const [left, , wide] = rtl.boxOf("popup more");
			expect(left + wide).toBe(rtl.boxOf("item more")[0]);
		});

		it("puts it above or below when neither side has room", async () => {
			const { press, boxOf } = await drawPlaced({ left: 2 }, { width: 12, height: 16 });
			await press("End");
			await press("Right");
			const [, y, , height] = boxOf("popup more");
			const row = boxOf("item more")[1];
			expect(y > row || y + height <= row).toBe(true);
		});

		it("moves it along with the menu", async () => {
			const { props, act, press, at } = await drawPlaced({ left: 2 });
			await press("End");
			await press("Right");
			const [x, y] = at("popup more");
			props.top = 6;
			await act();
			expect(at("popup more")).toEqual([x, y! + 2]);
		});
	});
});

describe("Menu.Portal", () => {
	it("draws the popup above all of the app, wherever the menu is in it", async () => {
		const { openByMouse, screen, names } = await drawMenu({
			positioner: { sideOffset: 9 },
			popup: { backgroundColor: "black" },
		});
		expect(screen()[16]).toBe("After");
		await openByMouse();
		expect(names()).toEqual(["Copy", "Cut", "Paste"]);
		expect(screen()[16]).toContain("Paste");
	});
});

describe("Menu.Backdrop", () => {
	it("covers the whole screen, also once the terminal is resized, and goes with the popup", async () => {
		const { setup, act, openByMouse, press, boxOf, find } = await drawMenu({
			backdrop: { backgroundColor: "blue" },
		});
		await openByMouse();
		expect(boxOf("backdrop")).toEqual([0, 0, 40, 20]);
		await act(() => setup.resize(60, 12));
		expect(boxOf("backdrop")).toEqual([0, 0, 60, 12]);
		await press("Escape");
		expect(find("backdrop")).toBeUndefined();
	});

	it("isn't there for a menu that hover opened, whose trigger the mouse still needs", async () => {
		const { hover, find } = await drawMenu({
			backdrop: {},
			trigger: { openOnHover: true, delay: 0 },
		});
		await hover("trigger");
		expect(find("backdrop")?.visible).toBe(false);
	});
});

describe("Menu.Arrow", () => {
	it("is past the popup's edge that faces the trigger, and on the other once it turned", async () => {
		const below = await drawPlaced({ arrow: true, positioner: { sideOffset: 1 } });
		expect(below.boxOf("arrow")[1]).toBe(below.boxOf("popup")[1] - 1);
		const above = await drawPlaced({ arrow: true, top: 14, positioner: { sideOffset: 1 } });
		const [, y, , height] = above.boxOf("popup");
		expect(above.boxOf("arrow")[1]).toBe(y + height);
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
