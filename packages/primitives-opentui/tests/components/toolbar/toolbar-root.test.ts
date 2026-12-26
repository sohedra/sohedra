// Toolbar in the terminal: a press on each item, what `disabled` on the toolbar or a group turns off, and a
// separator across it.
import { describe, expect, it } from "vitest";

import { drawnText } from "../../kit/kit-app.js";
import ToolbarDemo from "./fixtures/toolbar-demo.svelte";

/** Draws the toolbar and clicks each of `ids`; returns what was heard. */
async function clicked(ids: readonly string[], props: Record<string, unknown> = {}) {
	const heard: string[] = [];
	const { setup, frame } = await drawnText(ToolbarDemo, { ...props, heard });
	for (const id of ids) {
		const { x, y } = setup.renderer.root.findDescendantById(id)!;
		await setup.mockMouse.click(x, y);
	}
	return { heard, frame: await frame() };
}

describe("Toolbar.Root", () => {
	it("hears a press on each item", async () => {
		const { heard, frame } = await clicked(["undo", "cut", "help"]);
		expect(heard).toEqual(["undo", "cut", "help"]);
		expect(frame.split("\n")[0]).toMatch(/^Undo Gone Cut +Left Help 12/);
	});

	it("turns off all items but links with disabled, or a group's own", async () => {
		const ids = ["undo", "cut", "help"];
		expect((await clicked(ids, { disabled: true })).heard).toEqual(["help"]);
		expect((await clicked(ids, { groupOff: true })).heard).toEqual(["undo", "help"]);
	});
});
