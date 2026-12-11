// Popover.Popup on the terminal: its content gets the side the popup rendered on, and a press on
// it is a press inside the popup.
import { describe, expect, it } from "vitest";

import { drawPopover } from "../../kit/kit-popover.js";

describe("Popover.Popup", () => {
	it("gives its content the side it rendered on", async () => {
		const popover = await drawPopover({ side: "top", triggerTop: 0, triggerLeft: 12 });
		await popover.click(12, 0);
		expect((await popover.frame()).split("\n")[1]).toBe("          pop:bottom");
	});

	it("is the popover's popup: a press on it doesn't close the popover", async () => {
		const popover = await drawPopover();
		await popover.click(10, 2);
		await popover.click(12, 3);
		expect(popover.changes).toEqual(["outer:true:trigger-press"]);
		expect(popover.setup.renderer.root.getChildren()).toHaveLength(2);
	});
});
