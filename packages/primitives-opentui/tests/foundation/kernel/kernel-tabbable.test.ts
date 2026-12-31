// Tab in the terminal: it moves through the app's focusable elements in tree order and around its
// ends, takes a roving group as one stop, and is an element's to keep.
import type { InputRenderable } from "@opentui/core";
import type { TestRendererSetup } from "@opentui/core/testing";
import { describe, expect, it } from "vitest";

import { drawn } from "../../kit/kit-app.js";
import KernelTabbable from "./fixtures/kernel-tabbable.svelte";

/** Presses Tab, with Shift or without it, and says what has focus once the key is done. */
async function tab(setup: TestRendererSetup, shift = false): Promise<string | undefined> {
	setup.mockInput.pressTab({ shift });
	await Promise.resolve();
	return setup.renderer.currentFocusedRenderable?.id;
}

describe("Tab", () => {
	it("moves through the app in order, past what is hidden, disabled or not a tab stop", async () => {
		const setup = await drawn(KernelTabbable, {});
		const visited = [];
		for (let i = 0; i < 5; i++) {
			visited.push(await tab(setup));
		}
		expect(visited).toEqual(["first", "b", "field", "last", "first"]);
	});

	it("moves backwards with Shift, from the end when nothing has focus", async () => {
		const setup = await drawn(KernelTabbable, {});
		const visited = [];
		for (let i = 0; i < 5; i++) {
			visited.push(await tab(setup, true));
		}
		expect(visited).toEqual(["last", "field", "b", "first", "last"]);
	});

	it("stops at the item of a group that had focus last", async () => {
		const setup = await drawn(KernelTabbable, {});
		await tab(setup);
		await tab(setup);
		setup.mockInput.pressArrow("right");
		expect(await tab(setup)).toBe("field");
		expect(await tab(setup, true)).toBe("c");
	});

	it("leaves focus to an element that keeps the key", async () => {
		const setup = await drawn(KernelTabbable, { keeps: true });
		expect(await tab(setup, true)).toBe("last");
		expect(await tab(setup)).toBe("last");
	});

	it("leaves Tab to an editor that captures it", async () => {
		const setup = await drawn(KernelTabbable, {});
		await tab(setup, true);
		expect(await tab(setup, true)).toBe("field");
		const field = setup.renderer.root.findDescendantById("field") as InputRenderable;
		field.traits = { capture: ["tab"] };
		expect(await tab(setup)).toBe("field");
	});

	it("gives a paste right after it to the element it moved to", async () => {
		const setup = await drawn(KernelTabbable, {});
		await tab(setup);
		await tab(setup);
		setup.mockInput.pressTab();
		await setup.mockInput.pasteBracketedText("pasted");
		const field = setup.renderer.root.findDescendantById("field") as InputRenderable;
		expect(field.value).toBe("pasted");
	});

	it("gives a key typed right after it to the element it moved to", async () => {
		const setup = await drawn(KernelTabbable, {});
		await tab(setup);
		await tab(setup);
		setup.mockInput.pressTab();
		setup.mockInput.pressKey("x");
		const field = setup.renderer.root.findDescendantById("field") as InputRenderable;
		expect(field.value).toBe("x");
	});
});
