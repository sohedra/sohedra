// Menu.Input in the terminal: it has focus while its menu is open, filters by what is typed, and its keys
// work on the list and on the submenus.

import type { InputRenderable } from "@opentui/core";
import { describe, expect, it } from "vitest";

import { drawnText } from "../../kit/kit-app.js";
import MenuFilterDemo from "./fixtures/menu-filter-demo.svelte";

const NAMES = ["Copy", "Crop", "Curl", "Wrap", "size", "color", "Left"];
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function draw(props: Record<string, unknown> = {}) {
	const log: string[] = [];
	const { setup, frame } = await drawnText(MenuFilterDemo, { log, ...props });
	const { renderer, mockInput: keys, mockMouse: mouse } = setup;
	const find = (id: string) => renderer.root.findDescendantById(id);
	const press = async (run: () => void = () => {}) => {
		run();
		await frame();
		await frame();
		return renderer.currentFocusedRenderable?.id ?? null;
	};
	const isShown = (id: string) => find(id)?.visible === true;
	const at = (id: string) => [find(id)!.x + 1, find(id)!.y] as const;
	return {
		log,
		keys,
		press,
		isShown,
		find,
		listed: () => NAMES.filter(isShown),
		openByKey: async () => {
			await press(() => find("trigger")!.focus());
			return press(() => keys.pressEnter());
		},
		enter: () => press(() => keys.pressEnter()),
		arrow: (to: "up" | "down" | "left" | "right") => press(() => keys.pressArrow(to)),
		type: (text: string) =>
			press(() => {
				for (const key of text) keys.pressKey(key);
			}),
		click: async (id: string) => {
			await mouse.click(...at(id));
			return press();
		},
		rest: async (id: string) => {
			await mouse.moveTo(...at(id));
			await press();
			await wait(150);
			return press();
		},
		moveTo: async (id: string) => {
			await mouse.moveTo(...at(id));
			return press();
		},
	};
}

describe("Menu.Input", () => {
	it("has focus as the menu opens, lists what is typed, and presses an item on Enter", async () => {
		const { log, openByKey, type, listed, arrow, enter, isShown } = await draw();
		expect(await openByKey()).toBe("input");
		await type("cr");
		expect(listed()).toEqual(["Crop"]);
		expect(await arrow("down")).toBe("input");
		expect(await enter()).toBe("trigger");
		expect(isShown("popup")).toBe(false);
		expect(log.filter((entry) => !entry.includes("input-change"))).toEqual([
			"menu:true:trigger-press",
			"Crop",
			"menu:false:item-press",
			'"":popup-close',
		]);
	});

	it("hides a group it left no items in, and says that nothing is found", async () => {
		const { openByKey, type, isShown } = await draw();
		await openByKey();
		await type("wr");
		expect([isShown("Text"), isShown("Align")]).toEqual([true, false]);
		await type("x");
		expect([isShown("Text"), isShown("empty")]).toEqual([false, true]);
	});

	it("finds an item by its text that mounts while there is a query", async () => {
		const { openByKey, listed } = await draw({ provider: { defaultValue: "cu" } });
		await openByKey();
		expect(listed()).toEqual(["Curl"]);
		const later = await draw({ found: ["Crab"] });
		await later.openByKey();
		await later.type("cra");
		await later.press();
		expect(later.isShown("Crab")).toBe(true);
	});

	it("covers nothing with a list that has no items", async () => {
		const { openByKey, type, find, click } = await draw();
		await openByKey();
		await type("zz");
		const rows = ["input", "clear", "empty"].map((id) => [find(id)!.y, find(id)!.height]);
		const [[top]] = rows as [[number]];
		expect(rows).toEqual([
			[top, 1],
			[top + 1, 1],
			[top + 2, 1],
		]);
		await click("clear");
		expect((find("input") as InputRenderable).value).toBe("");
	});

	it("keeps focus when its close is canceled", async () => {
		const { openByKey, press, keys } = await draw({
			onOpenChange: (_: boolean, details: { reason: string; cancel(): void }) => {
				if (details.reason === "focus-out") details.cancel();
			},
		});
		await openByKey();
		expect(await press(() => keys.pressTab({ shift: true }))).toBe("input");
	});

	it.each([true, false])(
		"goes with Enter into a filterable submenu that the mouse opened, isPlain=%s",
		async (isPlain) => {
			const { click, rest, enter, isShown } = await draw({ isPlain });
			await click("trigger");
			await rest("color");
			expect(isShown("color-popup")).toBe(true);
			expect(await enter()).toBe("color-input");
			expect(isShown("color-popup")).toBe(true);
		},
	);

	it("toggles a checkable item and keeps focus", async () => {
		const { log, openByKey, type, arrow, enter } = await draw();
		await openByKey();
		await type("wrap");
		await arrow("down");
		expect(await enter()).toBe("input");
		expect(log.at(-1)).toBe("Wrap:true");
	});

	it("keeps focus while the mouse presses beside an item, and clears its text", async () => {
		const { openByKey, type, click, listed, find } = await draw();
		await openByKey();
		await type("wr");
		expect(await click("list")).toBe("input");
		expect(await click("clear")).toBe("input");
		expect((find("input") as InputRenderable).value).toBe("");
		expect(listed()).toEqual(NAMES);
	});

	it("stays above its trigger as what is typed makes it shorter", async () => {
		const { openByKey, type, listed, find } = await draw({ top: 18 });
		await openByKey();
		const bottom = () => find("popup")!.y + find("popup")!.height;
		expect(bottom()).toBe(18);
		await type("cr");
		expect(listed()).toEqual(["Crop"]);
		expect(bottom()).toBe(18);
	});

	it("closes with Shift+Tab, back to the trigger", async () => {
		const { log, openByKey, press, keys } = await draw();
		await openByKey();
		expect(await press(() => keys.pressTab({ shift: true }))).toBe("trigger");
		expect(log).toContain("menu:false:focus-out");
	});

	it("goes into a plain submenu with an arrow, and back to the highlighted trigger", async () => {
		const { log, openByKey, type, arrow, enter, isShown } = await draw();
		await openByKey();
		await type("size");
		await arrow("down");
		// The caret isn't at the end: the arrow is the text's.
		await arrow("left");
		expect(await arrow("right")).toBe("input");
		expect(isShown("size-popup")).toBe(false);
		expect(await arrow("right")).toBe("Small");
		expect(await arrow("left")).toBe("input");
		expect(isShown("size-popup")).toBe(false);
		// The trigger has its highlight back.
		expect(await enter()).toBe("Small");
		await arrow("down");
		expect(await enter()).toBe("trigger");
		expect(log).toContain("Large");
	});

	it("goes into a filterable submenu's own input, and back on the arrow and on Escape", async () => {
		const { openByKey, type, arrow, enter, isShown, press, keys } = await draw();
		await openByKey();
		await type("col");
		await arrow("down");
		expect(await arrow("right")).toBe("color-input");
		await type("bl");
		expect([isShown("Amber"), isShown("Blue")]).toEqual([false, true]);
		await arrow("left");
		await arrow("left");
		expect(isShown("color-popup")).toBe(true);
		expect(await arrow("left")).toBe("input");
		expect(isShown("color-popup")).toBe(false);
		expect(await enter()).toBe("color-input");
		keys.pressEscape();
		await wait(60);
		expect(await press()).toBe("input");
		expect([isShown("color-popup"), isShown("popup")]).toEqual([false, true]);
		expect(await arrow("right")).toBe("color-input");
	});

	it("filters a submenu of a plain menu, whose trigger gets focus back", async () => {
		const { openByKey, type, arrow, isShown } = await draw({ isPlain: true });
		expect(await openByKey()).toBe("Copy");
		await type("col");
		expect(await arrow("right")).toBe("color-input");
		await type("am");
		expect(isShown("Blue")).toBe(false);
		await arrow("left");
		await arrow("left");
		expect(await arrow("left")).toBe("color");
		expect(isShown("color-popup")).toBe(false);
	});

	it("closes a submenu once the text drops its trigger", async () => {
		const { click, rest, type, isShown } = await draw();
		await click("trigger");
		// The mouse opens it, and the input keeps focus.
		expect(await rest("size")).toBe("input");
		expect(isShown("size-popup")).toBe(true);
		await type("s");
		expect(isShown("size-popup")).toBe(true);
		expect(await type("x")).toBe("input");
		expect([isShown("size-popup"), isShown("size")]).toEqual([false, false]);
	});

	it("takes focus once the mouse is in its submenu, and gives it back", async () => {
		const { click, rest, moveTo, isShown } = await draw();
		await click("trigger");
		expect(await rest("color")).toBe("input");
		expect(await moveTo("color-list")).toBe("color-input");
		await rest("Copy");
		expect(isShown("color-popup")).toBe(false);
		expect(await moveTo("Crop")).toBe("input");
	});

	it("says again that it is highlighted once the mouse moves over the list", async () => {
		const { openByKey, arrow, moveTo, isShown } = await draw();
		await openByKey();
		await arrow("down");
		expect(isShown("field is highlighted")).toBe(false);
		await moveTo("Crop");
		expect(isShown("field is highlighted")).toBe(true);
	});

	it("throws outside a Menu.FilterProvider", async () => {
		const { Menu } = await import("../../../src/index.js");
		await expect(drawnText(Menu.Input, {})).rejects.toThrow(/Menu\.FilterProvider/);
	});
});
