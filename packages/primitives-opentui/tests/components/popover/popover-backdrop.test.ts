// Popover.Backdrop on the terminal: it covers the screen beneath the popup, so a press outside the
// popup lands on it, closes the popover and reaches nothing below; its content gets its state.
import { describe, expect, it } from "vitest";

import { drawParts } from "../../kit/kit-popover.js";

describe("Popover.Backdrop", () => {
	it("covers the screen beneath the popup, with its state", async () => {
		const popover = await drawParts({ backdrop: true });
		await popover.click(4, 1);
		expect((await popover.frame()).split("\n")[0]).toBe("backdrop:true");
		const backdrop = popover.setup.renderer.root.getChildren()[1]!.getChildren()[0]!;
		expect([backdrop.width, backdrop.height]).toEqual([30, 10]);
	});

	it("takes a press outside the popup: it closes the popover, and the trigger below hears none", async () => {
		const popover = await drawParts({ backdrop: true });
		await popover.click(4, 1);
		await popover.click(20, 1);
		expect(popover.changes).toEqual(["true:trigger-press", "content:a", "false:outside-press"]);
	});

	it("covers the screen again after a resize", async () => {
		const popover = await drawParts({ backdrop: true });
		await popover.click(4, 1);
		popover.setup.resize(40, 12);
		await popover.frame();
		const backdrop = popover.setup.renderer.root.getChildren()[1]!.getChildren()[0]!;
		expect([backdrop.width, backdrop.height]).toEqual([40, 12]);
	});
});
