// Toolbar.Input in the terminal, rendered as a number field's: what the field says of itself stays.
import { describe, expect, it } from "vitest";

import { drawnText } from "../../kit/kit-app.js";
import ToolbarNumberField from "./fixtures/toolbar-number-field.svelte";

describe("Toolbar.Input", () => {
	it("leaves a number field off", async () => {
		const { setup } = await drawnText(ToolbarNumberField, { disabled: true });
		expect(setup.renderer.root.findDescendantById("size")!.focusable).toBe(false);
	});
});
