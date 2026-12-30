import { describe, expect, it } from "vitest";

import { drawScreen } from "../../kit/kit-screen.svelte.js";
import MenubarDemo from "./fixtures/menubar-demo.svelte";
import MenubarOwn from "./fixtures/menubar-own.svelte";

/** The menubar, the main button down on "file" and dragged on to "edit". */
async function drawDragged() {
	const bar = await drawScreen(MenubarDemo, {});
	const { act, mouse, boxOf, find } = bar;
	const at = (id: string) => [boxOf(id)[0] + 1, boxOf(id)[1]] as const;
	await act(() => mouse.pressDown(...at("file")));
	await act(() => mouse.moveTo(...at("edit")));
	await act(() => new Promise((resolve) => setTimeout(resolve, 250)));
	return {
		...bar,
		opened: () => ["file", "edit", "view"].filter((id) => find(`${id}-popup`)?.visible),
		/** Drags the press on to `id`, where the button goes up. */
		letGo: async (id: string) => {
			await act(() => mouse.moveTo(...at(id)));
			await act(() => mouse.release(...at(id)));
		},
	};
}

describe("Menubar", () => {
	describe("a press on a trigger, dragged on to the next", () => {
		it("opens the menu of that, and presses the item it is released on", async () => {
			const { log, opened, letGo } = await drawDragged();
			expect(opened()).toEqual(["edit"]);
			await letGo("undo");
			expect(log).toContain("undo");
			expect(opened()).toEqual([]);
		});

		it.each(["page", "edit"])("closes all of it when it is released on %s", async (id) => {
			const { log, opened, letGo } = await drawDragged();
			await letGo(id);
			expect(opened()).toEqual([]);
			expect(log.at(-1)).toBe("edit:false:cancel-open");
		});
	});

	it("stays open when a press dragged on to the next menu is released on a submenu's trigger", async () => {
		const { log, act, mouse, boxOf, find } = await drawScreen(MenubarDemo, {});
		const at = (id: string) => [boxOf(id)[0] + 1, boxOf(id)[1]] as const;
		await act(() => mouse.pressDown(...at("edit")));
		await act(() => mouse.moveTo(...at("file")));
		await act(() => mouse.moveTo(...at("recent")));
		await act(() => mouse.release(...at("recent")));
		expect(find("file-popup")?.visible).toBe(true);
		expect(log.filter((entry) => entry.includes("cancel-open"))).toEqual([]);
	});

	it("closes when a press is released where a closed menu that stays mounted was", async () => {
		const { log, act, mouse, boxOf, click, hover, press } = await drawScreen(MenubarDemo, {
			keepMounted: true,
		});
		await click("file");
		await hover("view");
		const [x, y] = boxOf("zoom");
		await press("Escape");
		await act(() => mouse.pressDown(...(boxOf("file").slice(0, 2) as [number, number])));
		await act(() => mouse.moveTo(x, y));
		await act(() => mouse.release(x, y));
		expect(log.at(-1)).toBe("file:false:cancel-open");
	});

	it("opens no menu under the mouse once the app took the open one away", async () => {
		const { props, act, click, hover, find } = await drawScreen(MenubarDemo, { hasView: true });
		await click("view");
		props.hasView = false;
		await act();
		await hover("edit");
		expect(find("edit-popup")).toBeUndefined();
	});

	it("has an open menu do nothing any more once the app disables it", async () => {
		const { log, props, act, click } = await drawScreen(MenubarDemo, { disabled: false });
		await click("file");
		log.length = 0;
		props.disabled = true;
		await act();
		await click("new");
		expect(log).toEqual([]);
	});

	it("tells the popup of the next menu that it comes at once, and of none that a click does", async () => {
		const { click, hover, find } = await drawScreen(MenubarDemo, { keepMounted: true });
		await click("file");
		expect(find("file-popup undefined")).toBeDefined();
		await hover("edit");
		expect(find("edit-popup group")).toBeDefined();
		await click("edit");
		expect(find("edit-popup undefined")).toBeDefined();
	});

	it("keeps a menu open for a press on its trigger that is released elsewhere", async () => {
		const { act, mouse, boxOf, click, find } = await drawScreen(MenubarDemo, {});
		await click("file");
		const [x, y] = boxOf("file");
		await act(() => mouse.pressDown(x, y));
		await act(() => mouse.moveTo(35, 15));
		await act(() => mouse.release(35, 15));
		expect(find("file-popup")?.visible).toBe(true);
	});

	it("opens a menu once under the mouse also after the keys opened the one before", async () => {
		const { log, focus, press, hover } = await drawScreen(MenubarDemo, {});
		await focus("file");
		await press("Down");
		log.length = 0;
		await hover("edit");
		expect(log.filter((entry) => entry.startsWith("edit"))).toEqual(["edit:true:trigger-focus"]);
	});

	it("goes on with the arrows from the menu that the mouse went to", async () => {
		const { click, hover, press, find } = await drawScreen(MenubarDemo, {});
		await click("file");
		await hover("edit");
		await press("Right");
		expect(find("view-popup")?.visible).toBe(true);
	});

	it("opens a menu as the button goes down, and closes it with the whole next click", async () => {
		const { act, mouse, boxOf, find } = await drawScreen(MenubarDemo, {});
		const [x, y] = boxOf("file");
		const isOpen = () => find("file-popup")?.visible === true;
		await act(() => mouse.pressDown(x, y));
		expect(isOpen()).toBe(true);
		await act(() => mouse.release(x, y));
		expect(isOpen()).toBe(true);
		await act(() => mouse.pressDown(x, y));
		expect(isOpen()).toBe(true);
		await act(() => mouse.release(x, y));
		expect(isOpen()).toBe(false);
	});

	it("opens a submenu under the mouse, and goes on to another menu from it", async () => {
		const { act, hover, click, find, log } = await drawScreen(MenubarDemo, {});
		await click("file");
		await hover("recent");
		await act(() => new Promise((resolve) => setTimeout(resolve, 150)));
		await hover("notes");
		expect(find("recent-popup")?.visible).toBe(true);
		await hover("view");
		expect(find("view-popup")?.visible).toBe(true);
		expect([find("file-popup"), find("recent-popup")]).toEqual([undefined, undefined]);
		await click("zoom");
		expect(log.slice(-2)).toEqual(["zoom", "view:false:item-press"]);
	});

	it("opens no menu under the mouse once the last one was closed", async () => {
		const { click, press, hover, find } = await drawScreen(MenubarDemo, {});
		await click("file");
		await press("Escape");
		await hover("edit");
		expect(find("edit-popup")).toBeUndefined();
	});
});

describe("Menubar of the app's own controls", () => {
	it("goes through its triggers and opens their menus as with bare ones", async () => {
		const { click, press, hover, focused, linesOf, log } = await drawScreen(MenubarOwn, {});
		await click("file");
		expect(linesOf("file popup")).toEqual(["Open", "Share"]);
		await hover("help");
		expect(linesOf("file popup")).toBeNull();
		expect(linesOf("help popup")).toEqual(["About"]);
		await press("Left");
		await press("Down");
		await press("Enter");
		expect(log).toEqual(["Open"]);
		expect(focused()).toBe("file");
		await press("Right");
		expect(focused()).toBe("help");
	});

	it("gives focus back to its trigger after a dialog that an item opened", async () => {
		const { focus, press, focused, linesOf } = await drawScreen(MenubarOwn, {});
		await focus("file");
		await press("Down");
		await press("Down");
		await press("Enter");
		expect(linesOf("dialog")).toEqual(["Done"]);
		expect(focused()).toBe("done");
		await press("Escape");
		expect(focused()).toBe("file");
	});
});
