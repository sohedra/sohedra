// Menu in the terminal: the mouse and the keys open it, move through it, press an item and close it.
import { describe, expect, it } from "vitest";

import { drawnText } from "../../kit/kit-app.js";
import MenuDemo from "./fixtures/menu-demo.svelte";
import MenuDetached from "./fixtures/menu-detached.svelte";
import MenuWithSlider from "./fixtures/menu-with-slider.svelte";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function draw(props: Record<string, unknown> = {}) {
	const log: string[] = [];
	const { setup, frame } = await drawnText(MenuDemo, { log, ...props });
	const { renderer, mockInput: keys, mockMouse: mouse } = setup;
	const find = (id: string) => renderer.root.findDescendantById(id);
	/** What has focus once `press` was handled. */
	const focused = async (press?: () => void) => {
		press?.();
		await frame();
		await frame();
		return renderer.currentFocusedRenderable?.id ?? null;
	};
	return {
		log,
		setup,
		frame,
		find,
		focused,
		keys,
		mouse,
		click: async (id: string) => {
			const { x, y } = find(id)!;
			await mouse.click(x, y);
			await frame();
		},
		moveTo: async (id: string) => {
			const { x, y } = find(id)!;
			await mouse.moveTo(x, y);
			await frame();
		},
		type: async (text: string) => {
			keys.pressKey(text);
			return focused();
		},
		down: () => focused(() => keys.pressArrow("down")),
		up: () => focused(() => keys.pressArrow("up")),
		enter: () => focused(() => keys.pressEnter()),
	};
}

describe("Menu.Root", () => {
	it("opens on a click, and closes once an item is clicked", async () => {
		const { log, click, find, focused } = await draw();
		await click("trigger");
		expect(await focused()).toBe("popup");
		await click("Cut");
		expect(log).toEqual(["true:trigger-press", "Cut", "false:item-press"]);
		expect(find("popup")).toBeUndefined();
		expect(await focused()).toBe("trigger");
	});

	it.each([
		["Enter", "Copy"],
		["an arrow down", "Copy"],
		["an arrow up", "Delete"],
	])("opens on %s on its trigger, with an item highlighted", async (key, item) => {
		const { find, enter, down, up } = await draw();
		find("trigger")!.focus();
		const press = key === "Enter" ? enter : key === "an arrow down" ? down : up;
		expect(await press()).toBe(item);
	});

	it("moves with the arrows, Home and End, around its ends and over a disabled item", async () => {
		const { find, enter, down, up, focused, keys } = await draw();
		find("trigger")!.focus();
		await enter();
		expect([await down(), await down(), await down(), await down()]).toEqual([
			"Cut",
			"Paste",
			"Delete",
			"Copy",
		]);
		expect(await up()).toBe("Delete");
		expect(await focused(() => keys.pressKey("HOME"))).toBe("Copy");
		expect(await focused(() => keys.pressKey("END"))).toBe("Delete");
	});

	it("stops at its ends with `loopFocus={false}`", async () => {
		const { find, enter, up } = await draw({ loopFocus: false });
		find("trigger")!.focus();
		await enter();
		expect(await up()).toBe("Copy");
	});

	it("presses the highlighted item with Enter, but not a disabled one", async () => {
		const { log, find, enter, down } = await draw();
		find("trigger")!.focus();
		await enter();
		await down();
		await down();
		await enter();
		expect(log).toEqual(["true:trigger-press"]);
		await down();
		await enter();
		expect(log).toEqual(["true:trigger-press", "Delete", "false:item-press"]);
	});

	it("jumps to the item whose text is typed, in either case", async () => {
		const names = ["Copy", "Cut", "Save as", "Save"];
		const { find, enter, type, log } = await draw({ names });
		find("trigger")!.focus();
		await enter();
		expect(await type("C")).toBe("Cut");
		await wait(800);
		expect(await type("s")).toBe("Save as");
		await type("a");
		await type("v");
		await type("e");
		// A Space types while a name is being typed.
		expect(await type(" ")).toBe("Save as");
		expect(log).toEqual(["true:trigger-press"]);
	});

	it("highlights the item under the mouse, and none once it leaves", async () => {
		const { click, moveTo, focused, mouse, frame } = await draw();
		await click("trigger");
		await moveTo("Cut");
		expect(await focused()).toBe("Cut");
		await moveTo("Copy");
		expect(await focused()).toBe("Copy");
		await mouse.moveTo(40, 20);
		await frame();
		expect(await focused()).toBe("popup");
	});

	it("highlights the item a held button is dragged onto", async () => {
		const { click, mouse, moveTo, find, focused } = await draw();
		await click("trigger");
		await mouse.pressDown(find("Cut")!.x, find("Cut")!.y);
		await moveTo("Copy");
		expect(await focused()).toBe("Copy");
	});

	it("presses no item with a press that is dragged from one to another", async () => {
		const { log, click, mouse, find, frame } = await draw();
		await click("trigger");
		const { x, y } = find("Cut")!;
		await mouse.drag(x, y, find("Copy")!.x, find("Copy")!.y);
		await frame();
		expect(log).toEqual(["true:trigger-press"]);
		expect(find("popup")).toBeDefined();
	});

	it("lets a button in an item hear its click before the item does", async () => {
		const { log, click } = await draw({ isRemovable: true });
		await click("trigger");
		await click("remove Cut");
		expect(log).toEqual(["true:trigger-press", "remove Cut", "Cut", "false:item-press"]);
	});

	it("lets a slider in an item keep the mouse that is dragged off the item", async () => {
		const { setup, frame } = await drawnText(MenuWithSlider, {});
		const { renderer, mockMouse: mouse } = setup;
		await frame();
		const { x, y } = renderer.root.findDescendantById("control")!;
		await mouse.pressDown(x, y);
		await mouse.moveTo(x + 3, y + 1);
		await mouse.moveTo(x + 5, y + 1);
		expect(await frame()).toMatch(/^50$/m);
	});

	it("highlights nothing under the mouse with `highlightItemOnHover={false}`", async () => {
		const { click, moveTo, focused } = await draw({ highlightItemOnHover: false });
		await click("trigger");
		await moveTo("Cut");
		expect(await focused()).toBe("popup");
	});

	it("closes on Escape and on a press beside it, and gives focus back", async () => {
		const { log, click, keys, focused } = await draw();
		await click("trigger");
		keys.pressEscape();
		await wait(60);
		expect(await focused()).toBe("trigger");
		await click("trigger");
		await click("backdrop");
		expect(log.filter((entry) => entry.startsWith("false"))).toEqual([
			"false:escape-key",
			"false:outside-press",
		]);
	});

	it("keeps presses from the app below it, trigger included", async () => {
		const { log, click } = await draw({ names: ["Copy"] });
		await click("trigger");
		await click("trigger");
		expect(log).toEqual(["true:trigger-press", "false:outside-press"]);
	});

	it("leaves the app its presses with `modal={false}`", async () => {
		const { log, click } = await draw({ names: ["Copy"], modal: false, isBackdrop: false });
		await click("trigger");
		await click("trigger");
		expect(log).toEqual(["true:trigger-press", "false:trigger-press"]);
	});

	it("opens on hover with `openOnHover`", async () => {
		const { log, moveTo, mouse, frame } = await draw({ trigger: { openOnHover: true, delay: 0 } });
		await moveTo("trigger");
		expect(log).toEqual(["true:trigger-hover"]);
		await mouse.moveTo(50, 20);
		await wait(80);
		await frame();
		expect(log).toEqual(["true:trigger-hover", "false:trigger-hover"]);
	});

	it("scrolls a long list to the highlighted item, and keeps the menu on the screen", async () => {
		const names = Array.from({ length: 40 }, (_, index) => `Line ${index}`);
		const { find, enter, focused, keys, frame, mouse } = await draw({ names, isList: true });
		await mouse.moveTo(2, 5);
		find("trigger")!.focus();
		await enter();
		expect(find("list")!.height).toBeLessThanOrEqual(23);
		expect(await focused(() => keys.pressKey("END"))).toBe("Line 39");
		expect(await frame()).toContain("Line 39");
		// The mouse at rest over the list takes no highlight as a key scrolls it.
		expect(await focused()).toBe("Line 39");
	});

	it("is no higher than the room for it with a width of its own", async () => {
		const names = Array.from({ length: 40 }, (_, index) => `Line ${index}`);
		const popup = { width: 20 };
		const { click, focused, keys, frame } = await draw({ names, isList: true, popup });
		await click("trigger");
		expect(await focused(() => keys.pressKey("END"))).toBe("Line 39");
		expect(await frame()).toContain("Line 39");
	});

	it("scrolls a long list to the item whose text is typed, also after a click opened it", async () => {
		const names = [...Array.from({ length: 40 }, (_, index) => `Line ${index}`), "Zoom"];
		const { click, type, frame } = await draw({ names, isList: true });
		await click("trigger");
		expect(await type("z")).toBe("Zoom");
		expect(await frame()).toContain("Zoom");
	});

	it("highlights an item as the other Enter keys open it", async () => {
		const { find, focused, setup } = await draw();
		find("trigger")!.focus();
		expect(await focused(() => void setup.mockInput.pressKeys(["\n"]))).toBe("Copy");
	});

	it("shows the payload of the trigger that opened it", async () => {
		const { setup, frame } = await drawnText(MenuDetached, {});
		setup.renderer.root.findDescendantById("two")!.focus();
		setup.mockInput.pressEnter();
		expect(await frame()).toContain("plan.md");
	});
});
