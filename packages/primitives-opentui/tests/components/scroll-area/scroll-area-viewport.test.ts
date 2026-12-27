// ScrollArea.Viewport in the terminal: the wheel and the keys scroll its scrollbox, whose offset becomes
// the edges that overflow; Tab stops at it only while there is something to scroll.
import { describe, expect, it } from "vitest";

import { drawnText } from "../../kit/kit-app.js";
import ScrollAreaDemo from "./fixtures/scroll-area-demo.svelte";

async function draw(props: Record<string, unknown> = {}) {
	const { setup, frame } = await drawnText(ScrollAreaDemo, props);
	const lines = async () => (await frame()).split("\n");
	return {
		setup,
		row: async () => (await lines())[0]!.slice(0, 6),
		state: async () => (await lines()).at(-1),
	};
}

describe("ScrollArea.Viewport", () => {
	it("says which edges have more behind them, to the row", async () => {
		const { setup, row, state } = await draw();
		expect(await state()).toBe("hasOverflowY overflowYEnd");
		await setup.mockMouse.scroll(1, 1, "down");
		expect(await row()).toBe("line 1");
		expect(await state()).toContain("overflowYStart overflowYEnd");
		setup.renderer.root.findDescendantById("viewport")!.focus();
		setup.mockInput.pressKey("END");
		expect(await row()).toBe("line 8");
		expect(await state()).not.toContain("overflowYEnd");
	});

	it("shows that it scrolls", async () => {
		const { setup, state } = await draw();
		await setup.mockMouse.scroll(1, 1, "down");
		expect(await state()).toContain("scrolling");
	});

	it("goes on showing it through a slow drag of the scrollbar", async () => {
		const { setup, state } = await draw();
		await setup.mockMouse.pressDown(59, 0);
		await setup.mockMouse.moveTo(59, 1);
		await new Promise((resolve) => setTimeout(resolve, 600));
		expect(await state()).not.toContain("scrolling");
		await setup.mockMouse.moveTo(59, 3);
		expect(await state()).toContain("scrolling");
		await setup.mockMouse.release(59, 3);
	});

	it("is a stop for Tab only while something overflows, and keeps the focus it has", async () => {
		const { setup, state } = await draw();
		const { renderer, mockInput } = setup;
		const more = renderer.root.findDescendantById("more")!;
		mockInput.pressTab();
		await state();
		expect(renderer.currentFocusedRenderable?.id).toBe("viewport");
		await setup.mockMouse.click(more.x, more.y);
		expect(await state()).toBe("nothing");
		expect(renderer.currentFocusedRenderable?.id).toBe("viewport");
		renderer.currentFocusedRenderable!.blur();
		mockInput.pressTab();
		await state();
		expect(renderer.currentFocusedRenderable).toBeNull();
	});
});
