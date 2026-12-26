// Field.Error in the terminal: the messages of `validate`, a line each; gone once the value is right.
import { describe, expect, it } from "vitest";

import { drawnText } from "../../kit/kit-app.js";
import FieldDemo from "./fixtures/field-demo.svelte";

describe("Field.Error", () => {
	it("shows each message of validate on a line of its own", async () => {
		const validate = (value: unknown) => (value === "ab" ? null : ["Too short", "No"]);
		const { setup, frame } = await drawnText(FieldDemo, { validate, validationMode: "onChange" });
		setup.renderer.root.findDescendantById("control")!.focus();
		await setup.mockInput.typeText("a");
		expect(await frame()).toContain("a\nToo short\nNo\ninvalid");
		await setup.mockInput.typeText("b");
		expect(await frame()).toContain("ab\nvalid");
	});
});
