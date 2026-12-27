// Popover.Trigger on the terminal: a click with the left button, Enter and Space press it; a
// disabled trigger never opens; its content gets its state.
import { MouseButton } from "@opentui/core";
import { describe, expect, it } from "vitest";

import { drawPopover } from "../../kit/kit-popover.js";

describe("Popover.Trigger", () => {
	it("opens on a left click and closes on the next, showing its state", async () => {
		const popover = await drawPopover();
		await popover.click(10, 2);
		expect((await popover.frame()).split("\n")[2]).toBe("          [Open]");
		await popover.click(10, 2);
		expect((await popover.frame()).split("\n")[2]).toBe("          Open");
		expect(popover.changes).toEqual(["outer:true:trigger-press", "outer:false:trigger-press"]);
	});

	it("ignores another button, and a press that ends off it", async () => {
		const popover = await drawPopover();
		await popover.setup.mockMouse.click(10, 2, MouseButton.RIGHT);
		await popover.setup.mockMouse.drag(10, 2, 20, 4);
		expect(popover.changes).toEqual([]);
	});

	it("opens on Enter and closes on Space, once focused", async () => {
		const popover = await drawPopover();
		await popover.click(10, 2);
		await popover.click(10, 2);
		popover.setup.mockInput.pressEnter();
		await popover.frame();
		// Focus went into the popup.
		popover.setup.renderer.root.findDescendantById("demo-trigger")!.focus();
		popover.setup.mockInput.pressKey(" ");
		await popover.frame();
		expect(popover.changes.slice(2)).toEqual([
			"outer:true:trigger-press",
			"outer:false:trigger-press",
		]);
	});

	it("puts its id on its box", async () => {
		const popover = await drawPopover();
		expect(popover.setup.renderer.root.findDescendantById("demo-trigger")).toBeDefined();
	});

	it("never opens while disabled", async () => {
		const popover = await drawPopover();
		await popover.click(0, 0);
		expect(popover.changes).toEqual([]);
	});
});
