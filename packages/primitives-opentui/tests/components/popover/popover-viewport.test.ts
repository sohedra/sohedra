// Popover.Viewport on the terminal: it creates its content anew for each trigger the open popover
// moves to, and gives it its state: the direction it moved in stays.
import { describe, expect, it } from "vitest";

import { drawParts } from "../../kit/kit-popover.js";

describe("Popover.Viewport", () => {
	it("creates the content anew when the popover moves to another trigger", async () => {
		const popover = await drawParts();
		await popover.click(4, 1);
		await popover.click(20, 1);
		expect(popover.changes).toEqual([
			"true:trigger-press",
			"content:a",
			"true:trigger-press",
			"content:b",
		]);
		expect(await popover.frame()).toContain("b:false:right");
	});
});
