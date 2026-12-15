// Popover.Title on the terminal: its box carries its id, which it registers with the popover.
import { describe, expect, it } from "vitest";

import { drawParts } from "../../kit/kit-popover.js";

describe("Popover.Title", () => {
	it("registers the id on its box with the popover", async () => {
		const popover = await drawParts();
		await popover.click(4, 1);
		expect(await popover.frame()).toContain("ids:title|");
		expect(popover.setup.renderer.root.findDescendantById("title")).toBeDefined();
	});
});
