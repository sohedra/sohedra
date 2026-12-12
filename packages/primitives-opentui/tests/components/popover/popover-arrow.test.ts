// Popover.Arrow on the terminal: one cell past the popup's edge that faces the anchor, centred on
// the anchor; its content gets the side.
import { describe, expect, it } from "vitest";

import { drawParts } from "../../kit/kit-popover.js";

describe("Popover.Arrow", () => {
	it("points at the anchor from past the popup's facing edge", async () => {
		const popover = await drawParts();
		await popover.click(4, 1);
		const lines = (await popover.frame()).split("\n");
		expect(lines[2]).toBe("    ^");
		expect(lines[3]).toBe("Title");
	});
});
