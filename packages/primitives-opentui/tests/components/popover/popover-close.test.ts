// Popover.Close on the terminal: a click, Enter and Space close the popover through core's press;
// a disabled Close takes no focus and closes nothing.
import { describe, expect, it } from "vitest";

import { drawParts } from "../../kit/kit-popover.js";

describe("Popover.Close", () => {
	it("closes the popover on a left click", async () => {
		const popover = await drawParts();
		await popover.click(4, 1);
		await popover.click(0, 6);
		expect(popover.changes).toEqual(["true:trigger-press", "content:a", "false:close-press"]);
	});

	it("closes the popover on Enter and Space, once focused", async () => {
		const popover = await drawParts();
		for (const key of ["\r", " "]) {
			await popover.click(4, 1);
			popover.setup.renderer.root.findDescendantById("close")!.focus();
			popover.setup.mockInput.pressKey(key);
			await popover.frame();
		}
		expect(popover.changes.filter((change) => change.startsWith("false"))).toEqual([
			"false:close-press",
			"false:close-press",
		]);
	});

	it("takes no focus and closes nothing while disabled", async () => {
		const popover = await drawParts();
		await popover.click(4, 1);
		await popover.click(0, 7);
		const off = popover.setup.renderer.root.findDescendantById("close-off")!;
		expect(off.focusable).toBe(false);
		expect(popover.changes).toEqual(["true:trigger-press", "content:a"]);
	});
});
