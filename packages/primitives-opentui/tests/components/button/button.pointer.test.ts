// Button in the terminal: a click, Enter and Space press it; a disabled one hears none of them, and
// stays focusable only when asked to.
import { describe, expect, it } from "vitest";

import { drawn } from "../../kit/kit-app.js";
import ButtonDemo from "./fixtures/button-demo.svelte";

async function draw(props: { disabled?: boolean; focusableWhenDisabled?: boolean } = {}) {
	const presses: string[] = [];
	const setup = await drawn(ButtonDemo, { ...props, presses });
	await setup.renderOnce();
	return { setup, presses, box: setup.renderer.root.findDescendantById("button")! };
}

describe("Button", () => {
	it("hears a click, Enter and Space", async () => {
		const { setup, presses, box } = await draw();
		await setup.mockMouse.click(1, 0);
		box.focus();
		setup.mockInput.pressEnter();
		setup.mockInput.pressKey(" ");
		expect(presses).toEqual(["up", "return", "space"]);
	});

	it("hears nothing while disabled, and takes focus only when asked to", async () => {
		const { setup, presses, box } = await draw({ disabled: true });
		await setup.mockMouse.click(1, 0);
		expect(setup.captureCharFrame()).toMatch(/^Off/);
		expect(box.focusable).toBe(false);
		expect(presses).toEqual([]);
		const focusable = await draw({ disabled: true, focusableWhenDisabled: true });
		focusable.box.focus();
		focusable.setup.mockInput.pressEnter();
		expect(focusable.box.focused).toBe(true);
		expect(focusable.presses).toEqual([]);
	});
});
