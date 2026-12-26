// Fieldset.Root in the terminal: disabling it disables the controls in it.
import { describe, expect, it } from "vitest";

import { drawnText } from "../../kit/kit-app.js";
import FieldsetDemo from "./fixtures/fieldset-demo.svelte";

describe("Fieldset.Root", () => {
	it.each([
		[true, "off"],
		[false, "on"],
	])("with disabled %s has its switch turn %s", async (disabled, state) => {
		const { setup, frame } = await drawnText(FieldsetDemo, { disabled });
		const { x, y } = setup.renderer.root.findDescendantById("switch")!;
		await setup.mockMouse.click(x, y);
		expect((await frame()).split("\n").at(-1)).toBe(state);
	});
});
