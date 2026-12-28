// Menubar's focus: one stop for Tab, which the arrows move between the menus, also from inside one, and
// the mouse too once a menu is open.
import type { InputRenderable } from "@opentui/core";
import { describe, expect, it } from "vitest";

import { drawnText } from "../../kit/kit-app.js";
import MenubarDemo from "./fixtures/menubar-demo.svelte";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function draw(props: Record<string, unknown> = {}) {
	const log: string[] = [];
	const { setup, frame } = await drawnText(MenubarDemo, { log, ...props });
	const { renderer, mockInput: keys, mockMouse: mouse } = setup;
	const find = (id: string) => renderer.root.findDescendantById(id);
	const press = async (run: () => unknown) => {
		await run();
		await frame();
		await wait(5);
		await frame();
		return renderer.currentFocusedRenderable?.id ?? null;
	};
	const at = (id: string) => [find(id)!.x, find(id)!.y] as const;
	return {
		log,
		keys,
		find,
		press,
		focus: (id: string) => press(() => find(id)!.focus()),
		arrow: (to: "left" | "right" | "up" | "down") => press(() => keys.pressArrow(to)),
		enter: () => press(() => keys.pressEnter()),
		click: (id: string) => press(() => mouse.click(...at(id))),
		moveTo: (id: string) => press(() => mouse.moveTo(...at(id))),
		open: () =>
			["file", "recent", "edit", "view"].filter((id) => find(`${id}-popup`)?.visible === true),
	};
}

describe("Menubar", () => {
	it("moves between its triggers with the arrows, Home and End, and opens none by that", async () => {
		const { focus, arrow, press, keys, open } = await draw();
		await focus("file");
		expect(await arrow("right")).toBe("edit");
		expect(await press(() => keys.pressKey("END"))).toBe("view");
		expect(await arrow("right")).toBe("file");
		expect(await arrow("left")).toBe("view");
		expect(await press(() => keys.pressKey("HOME"))).toBe("file");
		expect(open()).toEqual([]);
	});

	it("moves to the next menu with an arrow in an open one", async () => {
		const { focus, arrow, open } = await draw();
		await focus("file");
		expect(await arrow("down")).toBe("new");
		await arrow("right");
		expect(open()).toEqual(["edit"]);
		await arrow("left");
		expect(open()).toEqual(["file"]);
		await arrow("left");
		expect(open()).toEqual(["view"]);
	});

	it("leaves a submenu its own arrows, and takes the ones it leaves", async () => {
		const { focus, arrow, open } = await draw();
		await focus("file");
		await arrow("down");
		await arrow("down");
		expect(await arrow("right")).toBe("notes");
		expect(open()).toEqual(["file", "recent"]);
		expect(await arrow("left")).toBe("recent");
		await arrow("right");
		await arrow("right");
		expect(open()).toEqual(["edit"]);
	});

	it("leaves a filterable menu's field its text, and takes the arrows it leaves", async () => {
		const { focus, arrow, press, keys, open } = await draw({ filters: true });
		await focus("edit");
		expect(await arrow("down")).toBe("edit-input");
		await press(() => keys.pressKey("x"));
		await arrow("left");
		expect(open()).toEqual(["edit"]);
		await arrow("right");
		await arrow("right");
		expect(open()).toEqual(["view"]);
	});

	it("goes through a filterable menu's items from its field, and stays for one's submenu", async () => {
		const { log, focus, arrow, enter, open } = await draw({ filters: true });
		await focus("edit");
		await arrow("down");
		await arrow("down");
		await arrow("up");
		await enter();
		expect(log).toContain("undo");
		await arrow("down");
		await arrow("down");
		expect(await arrow("right")).toBe("recent-input");
		expect(open()).toEqual(["recent", "edit"]);
	});

	it("leaves a filterable submenu its own arrows", async () => {
		const { focus, arrow, moveTo, press, open } = await draw({ filters: true });
		await focus("file");
		await arrow("down");
		await arrow("down");
		expect(await arrow("right")).toBe("recent-input");
		expect(await arrow("left")).toBe("recent");
		expect(open()).toEqual(["file"]);
		await moveTo("new");
		await moveTo("recent");
		await press(() => wait(150));
		expect(open()).toEqual(["file", "recent"]);
		await arrow("left");
		expect(open()).toEqual(["file"]);
	});

	it("types nothing in a filterable menu's field from its trigger", async () => {
		const { find, focus, click, press, keys } = await draw({ filters: true });
		await click("edit");
		await focus("edit");
		expect(await press(() => keys.pressKey("x"))).toBe("edit");
		expect((find("edit-input") as InputRenderable).value).toBe("");
	});

	it("passes a disabled menu by its keys, and opens none while it is disabled itself", async () => {
		const one = await draw({ isEditDisabled: true });
		await one.focus("file");
		await one.arrow("down");
		await one.arrow("right");
		expect(one.open()).toEqual(["view"]);
		const all = await draw({ disabled: true });
		await all.click("file");
		expect(all.open()).toEqual([]);
	});

	it("stands upright with orientation vertical, whose arrows are up and down", async () => {
		const { focus, arrow } = await draw({ orientation: "vertical" });
		await focus("file");
		expect(await arrow("down")).toBe("edit");
		expect(await arrow("up")).toBe("file");
	});

	it("gives focus back to its trigger on Escape", async () => {
		const { focus, arrow, press, keys, open } = await draw();
		await focus("edit");
		await arrow("down");
		keys.pressEscape();
		await wait(60);
		expect(await press(() => {})).toBe("edit");
		expect(open()).toEqual([]);
	});

	it("opens the menu of a trigger the mouse moves over, once one is open", async () => {
		const { click, moveTo, open } = await draw();
		await moveTo("edit");
		expect(open()).toEqual([]);
		await click("file");
		expect(open()).toEqual(["file"]);
		await moveTo("edit");
		expect(open()).toEqual(["edit"]);
		await moveTo("view");
		expect(open()).toEqual(["view"]);
	});

	it("closes on a second click on its trigger, and all of it as an item is pressed", async () => {
		const { log, click, open } = await draw();
		await click("file");
		await click("file");
		expect(open()).toEqual([]);
		await click("file");
		await click("new");
		expect(open()).toEqual([]);
		expect(log).toContain("new");
	});

	it.each([
		{ modal: true, heard: [] },
		{ modal: false, heard: ["page"] },
	])(
		"closes with a click beside it, which the page hears with modal=$modal: $heard",
		async (props) => {
			const { modal, heard } = props;
			const { log, click, open } = await draw({ modal });
			await click("view");
			await click("page");
			expect(open()).toEqual([]);
			expect(log.filter((entry) => entry === "page")).toEqual(heard);
		},
	);

	it("still takes the mouse once it has moved below an open menu's backdrop", async () => {
		const { click, find, moveTo, open, press } = await draw();
		await click("file");
		await press(() => (find("above")!.height = 3));
		await moveTo("edit");
		expect(open()).toEqual(["edit"]);
	});

	it("leaves the menu to the keys while the mouse rests on a trigger that opens on hover", async () => {
		const { click, moveTo, arrow, open } = await draw({ openOnHover: true });
		await click("file");
		await moveTo("edit");
		expect(open()).toEqual(["edit"]);
		await arrow("left");
		expect(open()).toEqual(["file"]);
	});
});
