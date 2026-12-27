// Dialog.Trigger by a handle: a dialog elsewhere opens with the payload of the trigger pressed.
import { describe, expect, it } from "vitest";

import { drawnText } from "../../kit/kit-app.js";
import DialogDetached from "./fixtures/dialog-detached.svelte";

describe("Dialog.Trigger", () => {
	it("opens the handle's dialog with its own payload", async () => {
		const { setup, frame } = await drawnText(DialogDetached, {});
		setup.renderer.root.findDescendantById("two")!.focus();
		setup.mockInput.pressEnter();
		expect(await frame()).toContain("plan.md");
	});
});
