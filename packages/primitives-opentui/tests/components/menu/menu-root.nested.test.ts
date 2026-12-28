import { describe, expect, it } from "vitest";

import { drawScreen } from "../../kit/kit-screen.svelte.js";
import MenuInPopup from "./fixtures/menu-in-popup.svelte";

const kinds = [
	{ name: "a menu in a popover", props: {} },
	{ name: "a menu in a modal popover", props: { panel: { modal: true } } },
	{ name: "a menu that isn't modal in a popover", props: { menu: { modal: false } } },
	{ name: "a menu in a dialog", props: { around: "dialog" } },
] as const;

describe("Menu.Root", () => {
	describe.each(kinds)("in another popup, as $name", ({ props }) => {
		it("leaves that open once an item is pressed, also a submenu's", async () => {
			const { log, click, press, find, linesOf, focused } = await drawScreen(MenuInPopup, props);
			await click("trigger");
			await click("item Name");
			expect(find("popup")).toBeUndefined();
			expect(focused()).toBe("trigger");
			await press("Enter");
			await press("Down");
			await press("Right");
			await press("Enter");
			expect(find("popup")).toBeUndefined();
			expect(linesOf("panel")).toEqual(["Sort"]);
			expect(log.filter((entry) => entry.startsWith("panel"))).toEqual([]);
		});

		it("closes before it on Escape", async () => {
			const { log, click, press, find, linesOf, focused } = await drawScreen(MenuInPopup, props);
			await click("trigger");
			log.length = 0;
			await press("Escape");
			expect(find("popup")).toBeUndefined();
			expect(focused()).toBe("trigger");
			expect(linesOf("panel")).not.toBeNull();
			await press("Escape");
			expect(linesOf("panel")).toBeNull();
			expect(log).toEqual(["menu:false:escape-key", "panel:false:escape-key"]);
		});
	});

	describe.each(kinds.filter(({ props }) => !("menu" in props)))("as $name", ({ props }) => {
		it("closes before it on a press outside both, its submenus along", async () => {
			const { log, click, press, find, linesOf } = await drawScreen(MenuInPopup, props);
			await click("trigger");
			await press("End");
			await press("Right");
			expect(find("popup Date")).toBeDefined();
			log.length = 0;
			await click("outside");
			expect(find("popup")).toBeUndefined();
			expect(find("popup Date")).toBeUndefined();
			expect(linesOf("panel")).not.toBeNull();
			expect([...log].sort()).toEqual(["menu:false:outside-press", "submenu:false:outside-press"]);
			await click("outside");
			expect(linesOf("panel")).toBeNull();
		});
	});

	it("in a popover closes before it on a press on its own Backdrop", async () => {
		const { click, find, linesOf } = await drawScreen(MenuInPopup, {
			backdrop: true,
			menu: { modal: false },
		});
		await click("trigger");
		await click("outside");
		expect(find("popup")).toBeUndefined();
		expect(linesOf("panel")).not.toBeNull();
	});
});
