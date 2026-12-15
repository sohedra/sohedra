// Popover.Description on the terminal: its box carries its id, generated without one, which it
// registers with the popover.
import { describe, expect, it } from "vitest";

import { drawParts } from "../../kit/kit-popover.js";

describe("Popover.Description", () => {
	it("registers the generated id on its box with the popover", async () => {
		const popover = await drawParts();
		await popover.click(4, 1);
		const id = /ids:title\|(\S+)/.exec(await popover.frame())![1]!;
		expect(popover.setup.renderer.root.findDescendantById(id)).toBeDefined();
	});
});
