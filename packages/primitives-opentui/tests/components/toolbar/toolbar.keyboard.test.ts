// Toolbar's keys in the terminal: the arrows move across buttons, toggles, links and a text field, past an item that
// takes no focus while it is off; the field keeps them until its caret is at an end.
import { describe, expect, it } from "vitest";

import { drawnText } from "../../kit/kit-app.js";
import ToolbarDemo from "./fixtures/toolbar-demo.svelte";

async function draw(props: Record<string, unknown> = {}) {
	const { setup, frame } = await drawnText(ToolbarDemo, props);
	return {
		keys: setup.mockInput,
		frame,
		focus: (id: string) => setup.renderer.root.findDescendantById(id)!.focus(),
		focused: () => setup.renderer.currentFocusedRenderable?.id,
	};
}

describe("Toolbar", () => {
	it("moves across its items, past one that takes no focus, and around its ends", async () => {
		const { keys, focus, focused } = await draw();
		focus("undo");
		const visited = [];
		for (let step = 0; step < 4; step++) {
			keys.pressArrow("right");
			visited.push(focused());
		}
		expect(visited).toEqual(["cut", "left", "help", "size"]);
		focus("undo");
		keys.pressArrow("left");
		expect(focused()).toBe("size");
	});

	it("moves up and down when it is vertical", async () => {
		const { keys, focus, focused } = await draw({ orientation: "vertical" });
		focus("undo");
		keys.pressArrow("right");
		expect(focused()).toBe("undo");
		keys.pressArrow("down");
		expect(focused()).toBe("cut");
	});

	it("leaves an arrow to its text field until the caret is at an end", async () => {
		const { keys, focus, focused, frame } = await draw();
		focus("size");
		await keys.typeText("3");
		keys.pressArrow("left");
		expect(focused()).toBe("size");
		keys.pressKey("HOME");
		keys.pressArrow("left");
		expect(focused()).toBe("help");
		expect(await frame()).toContain("3");
	});

	it("takes no text in a field that is off, which focus still reaches", async () => {
		const { keys, focus, focused, frame } = await draw({ inputOff: true });
		focus("help");
		keys.pressArrow("right");
		expect(focused()).toBe("size");
		await keys.typeText("3");
		await keys.pasteBracketedText("4");
		expect(await frame()).toMatch(/12\s*$/);
		keys.pressArrow("right");
		expect(focused()).toBe("undo");
	});
});
