// ContextMenu in the terminal: a right click opens it there, with the keyboard in it.
import { describe, expect, it } from "vitest";

import { drawnText } from "../../kit/kit-app.js";
import ContextMenuDemo from "./fixtures/context-menu-demo.svelte";

const RIGHT = 2;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function draw(props: Record<string, unknown> = {}) {
	const log: string[] = [];
	const { setup, frame } = await drawnText(ContextMenuDemo, { log, ...props });
	const { renderer, mockInput: keys, mockMouse: mouse } = setup;
	const find = (id: string) => renderer.root.findDescendantById(id);
	const focused = async (press?: () => void) => {
		press?.();
		await frame();
		await frame();
		return renderer.currentFocusedRenderable?.id ?? null;
	};
	const placeOf = () => [find("positioner")!.x, find("positioner")!.y];
	return {
		log,
		keys,
		mouse,
		find,
		focused,
		placeOf,
		rightClick: async (x: number, y: number) => {
			await mouse.click(x, y, RIGHT);
			return focused();
		},
		click: async (x: number, y: number) => {
			await mouse.click(x, y);
			return focused();
		},
	};
}

describe("ContextMenu.Root", () => {
	it("opens below a right click, and closes as an item is pressed", async () => {
		const { log, rightClick, placeOf, click } = await draw();
		expect(await rightClick(5, 3)).toBe("popup");
		expect(placeOf()).toEqual([5, 4]);
		await click(5, 4);
		expect(log).toEqual(["card:true:trigger-press", "copy", "card:false:item-press"]);
	});

	it("presses no item with a press that is dragged from one to another", async () => {
		const { log, rightClick, find, focused, mouse } = await draw();
		await rightClick(5, 3);
		const { x, y } = find("share")!;
		await mouse.drag(x, y, find("copy")!.x, find("copy")!.y);
		await focused();
		expect(log).toEqual(["card:true:trigger-press"]);
	});

	it("opens on no other button, and beside its trigger on none", async () => {
		const { log, rightClick, click } = await draw();
		await click(5, 3);
		await rightClick(40, 3);
		expect(log).toEqual([]);
	});

	it("moves with the arrows, opens a submenu, and closes on Escape", async () => {
		const { log, rightClick, focused, keys } = await draw();
		await rightClick(5, 3);
		expect(await focused(() => keys.pressArrow("down"))).toBe("copy");
		expect(await focused(() => keys.pressArrow("down"))).toBe("share");
		expect(await focused(() => keys.pressArrow("right"))).toBe("mail");
		keys.pressEscape();
		await wait(60);
		expect(await focused()).toBe("share");
		keys.pressEscape();
		await wait(60);
		await focused();
		expect(log.at(-1)).toBe("card:false:escape-key");
	});

	it("opens again at another place", async () => {
		const { rightClick, placeOf, keys, focused } = await draw();
		await rightClick(5, 3);
		keys.pressEscape();
		await wait(60);
		await focused();
		await rightClick(9, 1);
		expect(placeOf()).toEqual([9, 2]);
	});

	it("ends at the mouse and shifts up in the corner of the screen", async () => {
		const { rightClick, placeOf, find, focused } = await draw();
		const card = find("card") as unknown as { width: string; height: string };
		card.width = "100%";
		card.height = "100%";
		await focused();
		await rightClick(58, 23);
		// Its last cell is the one that was clicked, in a menu 5 wide and 2 high.
		expect(placeOf()).toEqual([54, 22]);
	});

	it("leaves a right click on a trigger inside to that one", async () => {
		const { log, rightClick, find } = await draw({ isNested: true });
		const { x, y } = find("inner")!;
		await rightClick(x, y);
		expect(log).toEqual(["inner:true:trigger-press"]);
	});

	it("opens nothing while it is disabled", async () => {
		const { log, rightClick } = await draw({ disabled: true });
		await rightClick(5, 3);
		expect(log).toEqual([]);
	});
});
