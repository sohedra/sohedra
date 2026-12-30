import type { ScrollBoxRenderable } from "@opentui/core";
import { describe, expect, it } from "vitest";

import { drawMenu } from "../../kit/kit-menu.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";
import MenuScrolled from "./fixtures/menu-scrolled.svelte";

const lines = (count = 30) =>
	Array.from({ length: count }, (_, index) => ({ label: `Line ${index}` }));
const long = { items: lines(), list: { maxHeight: 5 } };

describe("Menu.List", () => {
	it("scrolls under the mouse wheel, and an item it brought is pressed by a click", async () => {
		const { log, act, mouse, click, openByMouse, boxOf, names } = await drawMenu(long);
		await openByMouse();
		const [x, y] = boxOf("list");
		for (let i = 0; i < 6; i++) {
			await act(() => mouse.scroll(x + 2, y + 1, "down"));
		}
		const [, second] = names();
		expect(names()).not.toContain("Line 0");
		await click(`item ${second}`);
		expect(log).toEqual([second, "false:item-press"]);
	});

	it("starts from the top on each opening, also of a popup that stays mounted", async () => {
		const { openByKey, openByMouse, press, names } = await drawMenu({
			...long,
			portal: { keepMounted: true },
		});
		await openByKey();
		await press("End");
		expect(names()).not.toContain("Line 0");
		await press("Escape");
		await openByMouse();
		expect(names()[0]).toBe("Line 0");
	});

	it("opens at its end on an arrow up", async () => {
		const { openByKey, names, focused } = await drawMenu(long);
		await openByKey("Up");
		expect(focused()).toBe("item Line 29");
		expect(names()).toContain("Line 29");
	});

	it("is as high as its items when there is room, and the popup never higher than the room", async () => {
		const few = await drawMenu({ list: {} });
		await few.openByMouse();
		expect(few.boxOf("list")[3]).toBe(3);
		for (const popup of [{}, { width: 20 }]) {
			const { openByMouse, boxOf, press, highlighted } = await drawMenu({
				items: lines(),
				list: {},
				popup,
			});
			await openByMouse();
			const [, y, , height] = boxOf("popup");
			expect(y + height).toBeLessThanOrEqual(20);
			await press("End");
			expect(highlighted()).toEqual(["Line 29"]);
		}
	});

	it("can be left out: the popup of a long menu still keeps to the screen", async () => {
		const { openByMouse, boxOf } = await drawMenu({ items: lines() });
		await openByMouse();
		const [, y, , height] = boxOf("popup");
		expect(y + height).toBeLessThanOrEqual(20);
	});

	it("has the popup take focus when what is between its items is pressed", async () => {
		const { openByMouse, focus, click, focused, listed } = await drawMenu({
			items: [{ label: "Copy" }, { label: "line", kind: "line" }, { label: "Cut" }],
			list: {},
			popupButton: true,
		});
		await openByMouse();
		await focus("undo");
		await click("list");
		expect(listed()).not.toBeNull();
		expect(focused()).toBe("popup");
	});
});

describe("the page behind an open menu", () => {
	/** The scrolled page, and how many lines it is scrolled after a turn of the wheel beside the popup. */
	async function draw(modal: boolean) {
		const menu = await drawScreen(MenuScrolled, { modal });
		const page = menu.find("page") as ScrollBoxRenderable;
		return {
			...menu,
			scrolledBy: async () => {
				const before = page.scrollTop;
				await menu.act(() => menu.mouse.scroll(30, 12, "down"));
				return page.scrollTop - before;
			},
		};
	}

	it("stays where it is under the wheel while a modal one is open, and scrolls again after", async () => {
		const { click, press, scrolledBy } = await draw(true);
		await click("trigger");
		expect(await scrolledBy()).toBe(0);
		await press("Escape");
		expect(await scrolledBy()).toBeGreaterThan(0);
	});

	it("scrolls with `modal={false}`, and the popup follows its trigger", async () => {
		const { click, boxOf, scrolledBy } = await draw(false);
		await click("trigger");
		const [, before] = boxOf("popup");
		const by = await scrolledBy();
		expect(by).toBeGreaterThan(0);
		expect(boxOf("trigger")[1]).toBe(4 - by);
		expect(boxOf("popup")[1]).toBeLessThan(before);
	});
});
