// Popover.Root on the terminal: while open, Escape and a press outside close it, through the
// listeners the root adds; a nested popover answers first.
import { describe, expect, it } from "vitest";

import { drawPopover } from "../../kit/kit-popover.js";

describe("Popover.Root", () => {
	it("closes on Escape", async () => {
		const popover = await drawPopover();
		await popover.click(10, 2);
		popover.setup.mockInput.pressEscape();
		expect(await popover.frame()).toBe("Off\n\n          Open\n\n\n\noutside");
		expect(popover.changes).toEqual(["outer:true:trigger-press", "outer:false:escape-key"]);
	});

	it("closes on a press outside, not on one inside the popup", async () => {
		const popover = await drawPopover();
		await popover.click(10, 2);
		await popover.click(9, 3);
		expect(popover.changes).toEqual(["outer:true:trigger-press"]);
		await popover.click(2, 6);
		expect(popover.changes).toEqual(["outer:true:trigger-press", "outer:false:outside-press"]);
	});

	it("listens only while open", async () => {
		const popover = await drawPopover();
		popover.setup.mockInput.pressEscape();
		await popover.click(2, 6);
		expect(popover.changes).toEqual([]);
	});

	it("lets a nested popover answer Escape and keep a press inside it inside", async () => {
		const popover = await drawPopover({ nested: true });
		await popover.click(10, 2);
		await popover.click(18, 3);
		expect((await popover.frame()).split("\n")[3]).toBe("        pop:bottom+inner");
		await popover.click(20, 3);
		popover.setup.mockInput.pressEscape();
		await popover.frame();
		expect(popover.changes).toEqual([
			"outer:true:trigger-press",
			"inner:true:trigger-press",
			"inner:false:escape-key",
		]);
		await popover.click(18, 3);
		await popover.click(2, 6);
		expect(popover.changes.slice(3)).toEqual([
			"inner:true:trigger-press",
			"outer:false:outside-press",
			"inner:false:outside-press",
		]);
	});

	it("closes with a nested popover whose app lets Escape go on, from a trigger in it", async () => {
		const popover = await drawPopover({ nested: true, letsEscapeOn: true });
		await popover.click(10, 2);
		await popover.click(18, 3);
		popover.changes.length = 0;
		// Focus is in the nested popover, which isn't in the one around it.
		popover.setup.mockInput.pressEscape();
		await popover.frame();
		expect(popover.changes).toEqual(["inner:false:escape-key"]);
		await popover.click(18, 3);
		popover.setup.mockInput.pressTab({ shift: true });
		popover.setup.mockInput.pressEscape();
		await popover.frame();
		expect(popover.changes.slice(2)).toEqual(["inner:false:escape-key", "outer:false:escape-key"]);
	});

	it("keeps a press in a later popup from counting as outside an earlier one", async () => {
		const popover = await drawPopover({ other: true });
		await popover.click(10, 2);
		popover.changes.length = 0;
		await popover.click(9, 3);
		expect(popover.changes).toEqual([]);
	});

	it("draws the popup while `open` says so", async () => {
		const popover = await drawPopover({ open: true });
		expect((await popover.frame()).split("\n")[3]).toBe("        pop:bottom");
	});
});
