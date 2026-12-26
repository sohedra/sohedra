// Field.Control in the terminal: in `onBlur` mode leaving it validates, and a disabled one takes no
// key.
import { describe, expect, it } from "vitest";

import { drawnText } from "../../kit/kit-app.js";
import FieldDemo from "./fixtures/field-demo.svelte";

describe("Field.Control", () => {
	it("validates as it is left with validationMode onBlur, and again as it is fixed", async () => {
		const { setup, frame } = await drawnText(FieldDemo, { validationMode: "onBlur", value: "A" });
		const control = setup.renderer.root.findDescendantById("control")!;
		control.focus();
		setup.mockInput.pressBackspace();
		expect(await frame()).not.toContain("Enter a name");
		setup.mockInput.pressTab();
		expect(await frame()).toContain("Enter a name\ninvalid");
		control.focus();
		await setup.mockInput.typeText("B");
		expect(await frame()).toContain("B\nvalid");
	});

	it("takes no key once its field is disabled", async () => {
		const { setup, frame } = await drawnText(FieldDemo, { disabled: true, value: "A" });
		setup.renderer.root.findDescendantById("control")!.focus();
		await setup.mockInput.typeText("B");
		expect(await frame()).toContain("Name\nA\n");
	});
});
