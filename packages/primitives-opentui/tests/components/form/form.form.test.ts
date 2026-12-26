// Form in the terminal: a submit Button, Enter in a text field and `submit()` submit it. An invalid
// one calls nothing and focuses its first invalid field; a reset puts every control back.
import { describe, expect, it } from "vitest";

import type { FormActions } from "../../../src/index.js";
import { drawnText } from "../../kit/kit-app.js";
import FormDemo from "./fixtures/form-demo.svelte";

async function draw(props: Record<string, unknown> = {}) {
	const { setup, frame } = await drawnText(FormDemo, props);
	const focus = (id: string) => setup.renderer.root.findDescendantById(id)!.focus();
	return {
		frame,
		focus,
		keys: setup.mockInput,
		focused: () => setup.renderer.currentFocusedRenderable?.id,
		/** Gives every field a value the form takes, by the keyboard alone. */
		async fill() {
			focus("name");
			await setup.mockInput.typeText("Ada");
			setup.mockInput.pressTab();
			setup.mockInput.pressTab();
			setup.mockInput.pressKey(" ");
			await frame();
		},
	};
}

describe("Form", () => {
	it("submits nothing while a field is invalid, and focuses the first", async () => {
		const { frame, focus, keys, focused } = await draw();
		focus("submit");
		keys.pressEnter();
		const drawn = await frame();
		expect(drawn).toContain("Enter a name");
		expect(drawn).toContain("Accept the terms");
		expect(drawn).toContain("nothing");
		expect(focused()).toBe("name");
	});

	it("submits the values by name on Enter in a text field", async () => {
		const { frame, focus, keys, fill } = await draw();
		await fill();
		focus("email");
		keys.pressEnter();
		expect(await frame()).toContain('{"name":"Ada","email":"a@b.c","terms');
	});

	it("puts every control back with a reset Button", async () => {
		const { frame, focus, keys, fill } = await draw();
		await fill();
		focus("reset");
		keys.pressEnter();
		expect(await frame()).not.toContain("Ada");
		focus("submit");
		keys.pressEnter();
		expect(await frame()).toContain("Accept the terms");
	});

	it("submits and resets from code", async () => {
		const actions: Partial<FormActions> = {};
		const { frame, fill } = await draw({ actions });
		await fill();
		actions.submit!();
		expect(await frame()).toContain('"Ada"');
		actions.reset!();
		expect((await frame()).split("\n")[0]).toBe("");
	});
});
