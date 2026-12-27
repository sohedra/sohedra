// Dialog.Trigger by a handle: a dialog elsewhere opens with the payload of the trigger pressed.
import { render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import DialogDetached from "./fixtures/dialog-detached.svelte";

describe("Dialog.Trigger", () => {
	it("opens the handle's dialog with its own payload", async () => {
		await render(DialogDetached);
		await userEvent.tap(screen.getByTestId("two"));
		expect(screen.getByTestId("file").text).toBe("plan.md");
		await userEvent.tap(screen.getByTestId("one"));
		expect(screen.getByTestId("file").text).toBe("notes.txt");
	});
});
