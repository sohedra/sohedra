// Submenus in the terminal: the arrows, Enter, a click and the mouse at rest open one, and what closes
// one or all.
import { describe, expect, it } from "vitest";

import { drawnText } from "../../kit/kit-app.js";
import MenuView from "./fixtures/menu-view.svelte";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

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
		moveTo: async (id: string) => {
			await mouse.moveTo(...at(id));
			return focused();
		},
		isShown: (id: string) => find(id) !== undefined,
		open: () =>
			["popup", "theme-popup", "more-popup", "zoom-popup"].filter((id) => find(id) !== undefined),
	};
}

describe("Menu.SubmenuRoot", () => {
	it("opens on an arrow toward it, on its first item, and closes on the arrow back", async () => {
		const { log, openByKey, arrow, open } = await draw();
		await openByKey();
		expect(await arrow("down")).toBe("theme");
		expect(await arrow("right")).toBe("light");
		expect(open()).toEqual(["popup", "theme-popup"]);
		expect(await arrow("left")).toBe("theme");
		expect(log).toEqual(["theme:true:list-navigation", "theme:false:list-navigation"]);
		// The parent's arrows go on from the trigger.
		expect(await arrow("down")).toBe("zoom");
	});

	it("goes two levels deep and back", async () => {
		const { openByKey, arrow, enter, open } = await draw();
		await openByKey();
		await arrow("down");
		await enter();
		await arrow("down");
		expect(await arrow("down")).toBe("more");
		expect(await enter()).toBe("contrast");
		expect(open()).toEqual(["popup", "theme-popup", "more-popup"]);
		expect(await arrow("left")).toBe("more");
		expect(await arrow("left")).toBe("theme");
	});

	it("closes with the whole menu once an item in it is pressed, and focus goes back", async () => {
		const { openByKey, arrow, enter, open, focused } = await draw();
		await openByKey();
		await arrow("up");
		await enter();
		await enter();
		expect(open()).toEqual([]);
		expect(await focused()).toBe("trigger");
	});

	it.each([
		{ closeParentOnEsc: false, left: ["popup"] },
		{ closeParentOnEsc: true, left: [] },
	])("leaves $left on Escape with closeParentOnEsc=$closeParentOnEsc", async (props) => {
		const { closeParentOnEsc, left } = props;
		const { openByKey, arrow, keys, open, focused } = await draw({ submenu: { closeParentOnEsc } });
		await openByKey();
		await arrow("down");
		await arrow("right");
		keys.pressEscape();
		await wait(60);
		await focused();
		expect(open()).toEqual(left);
	});

	it("opens once the mouse rests on its trigger, and gives way to another", async () => {
		const { click, moveTo, open, focused } = await draw();
		await click("trigger");
		await moveTo("wrap");
		await moveTo("theme");
		expect(open()).toEqual(["popup"]);
		await wait(150);
		await focused();
		expect(open()).toEqual(["popup", "theme-popup"]);
		await moveTo("zoom");
		await wait(150);
		await focused();
		expect(open()).toEqual(["popup", "zoom-popup"]);
	});

	it("opens nothing from a disabled trigger", async () => {
		const { openByKey, arrow, enter, open } = await draw({ isDisabled: true });
		await openByKey();
		expect(await arrow("down")).toBe("theme");
		await arrow("right");
		await enter();
		expect(open()).toEqual(["popup"]);
	});
});
