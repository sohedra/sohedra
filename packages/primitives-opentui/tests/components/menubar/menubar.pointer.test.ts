import { describe, expect, it } from "vitest";

import { drawScreen } from "../../kit/kit-screen.svelte.js";
import MenubarDemo from "./fixtures/menubar-demo.svelte";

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
});
