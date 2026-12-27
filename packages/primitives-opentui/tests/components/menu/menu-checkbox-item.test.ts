// Menu's checkbox and radio items in the terminal: Enter, Space and a click tick them, and the menu
// stays open.
import { describe, expect, it } from "vitest";

import { drawnText } from "../../kit/kit-app.js";
import MenuView from "./fixtures/menu-view.svelte";

async function draw(props: Record<string, unknown> = {}) {
	const log: string[] = [];
	const { setup, frame } = await drawnText(MenuView, { log, ...props });
	const { renderer, mockInput: keys, mockMouse: mouse } = setup;
	const find = (id: string) => renderer.root.findDescendantById(id);
	const focused = async (press?: () => void) => {
		press?.();
		await frame();
		await frame();
		return renderer.currentFocusedRenderable?.id ?? null;
	};
	const arrow = (to: "up" | "down" | "left" | "right") => focused(() => keys.pressArrow(to));
	const at = (id: string) => [find(id)!.x + 1, find(id)!.y] as const;
	return {
		log,
		keys,
		focused,
		arrow,
		enter: () => focused(() => keys.pressEnter()),
		/** Opens the menu from the keyboard: its first item has focus then. */
		openByKey: async () => {
			find("trigger")!.focus();
			await focused(() => keys.pressEnter());
			log.length = 0;
		},
		click: async (id: string) => {
			await mouse.click(...at(id));
			return focused();
		},
		isShown: (id: string) => find(id) !== undefined,
	};
}

describe("Menu.CheckboxItem", () => {
	it("toggles on Enter, Space and a click, and keeps the menu open", async () => {
		const { log, openByKey, enter, focused, keys, click, isShown } = await draw();
		await openByKey();
		expect(await enter()).toBe("wrap");
		expect(isShown("wrap-on")).toBe(true);
		await focused(() => keys.pressKey(" "));
		expect(isShown("wrap-on")).toBe(false);
		await click("wrap");
		expect(log).toEqual(["wrap:true", "wrap:false", "wrap:true"]);
		expect(isShown("popup")).toBe(true);
	});

	it("closes the menu with `closeOnClick`", async () => {
		const { log, openByKey, enter } = await draw({ wrap: { closeOnClick: true } });
		await openByKey();
		await enter();
		expect(log).toEqual(["wrap:true", "view:false:item-press"]);
	});
});

describe("Menu.RadioItem", () => {
	it("chooses its value alone", async () => {
		const { log, openByKey, arrow, enter, isShown } = await draw();
		await openByKey();
		await arrow("down");
		expect(await arrow("right")).toBe("light");
		expect([isShown("light-on"), isShown("dark-on")]).toEqual([true, false]);
		await arrow("down");
		await enter();
		expect([isShown("light-on"), isShown("dark-on")]).toEqual([false, true]);
		expect(log.at(-1)).toBe("theme:dark");
	});
});
