// Checkbox.Root in the terminal: a click or Space ticks it, Enter submits its form, and a required one
// blocks it.
import { describe, expect, it } from "vitest";

import { drawnText } from "../../kit/kit-app.js";
import CheckboxDemo from "./fixtures/checkbox-demo.svelte";

describe("Checkbox.Root", () => {
	it("is ticked by a click on it or on its label, once each", async () => {
		const { setup, frame } = await drawnText(CheckboxDemo, { checked: true });
		expect(await frame()).toBe("x Terms\non nothing");
		await setup.mockMouse.click(0, 0);
		expect(await frame()).toContain("off nothing");
		await setup.mockMouse.click(3, 0);
		expect(await frame()).toContain("on nothing");
	});

	it("submits its form on Enter, once it is ticked if it must be", async () => {
		const { setup, frame } = await drawnText(CheckboxDemo, { required: true });
		setup.renderer.root.findDescendantById("checkbox")!.focus();
		setup.mockInput.pressEnter();
		expect(await frame()).toContain("Accept them\noff nothing");
		setup.mockInput.pressKey(" ");
		setup.mockInput.pressEnter();
		expect(await frame()).toBe('x Terms\non {"terms":true}');
	});
});
