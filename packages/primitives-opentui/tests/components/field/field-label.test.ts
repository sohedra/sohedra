// Field.Label in the terminal: a press on it focuses its text field, or presses its switch, once.
import { describe, expect, it } from "vitest";

import { drawnText } from "../../kit/kit-app.js";
import FieldDemo from "./fixtures/field-demo.svelte";
import FieldScrolled from "./fixtures/field-scrolled.svelte";

describe("Field.Label", () => {
	it("focuses its text field, unless it is disabled", async () => {
		const { setup } = await drawnText(FieldDemo, {});
		await setup.mockMouse.click(1, 0);
		expect(setup.renderer.currentFocusedRenderable?.id).toBe("control");
		const disabled = await drawnText(FieldDemo, { disabled: true });
		await disabled.setup.mockMouse.click(1, 0);
		expect(disabled.setup.renderer.currentFocusedRenderable).toBeNull();
	});

	it("presses the switch in it, which a click on the switch itself does once", async () => {
		const { setup, frame } = await drawnText(FieldDemo, {});
		const place = (id: string) => setup.renderer.root.findDescendantById(id)!;
		await setup.mockMouse.click(1, place("switch-label").y);
		expect(await frame()).toContain("on dirty");
		await setup.mockMouse.click(place("switch").x, place("switch").y);
		expect(await frame()).toContain("\noff");
	});

	it("leaves a press on a button in it to that button", async () => {
		const { setup, frame } = await drawnText(FieldDemo, {});
		const { x, y } = setup.renderer.root.findDescendantById("why")!;
		await setup.mockMouse.click(x, y);
		expect(await frame()).toMatch(/\noff\b/);
	});

	it("focuses its text field, not the scrollbox around them", async () => {
		const { setup } = await drawnText(FieldScrolled, {});
		const { x, y } = setup.renderer.root.findDescendantById("label")!;
		await setup.mockMouse.click(x, y);
		expect(setup.renderer.currentFocusedRenderable?.id).toBe("control");
	});
});
