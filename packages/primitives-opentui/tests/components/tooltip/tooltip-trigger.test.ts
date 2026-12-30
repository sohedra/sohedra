import { describe, expect, it, onTestFinished, vi } from "vitest";

import { drawEntry } from "../../kit/kit-entry.js";
import TooltipOnControls from "./fixtures/tooltip-on-controls.svelte";

async function draw() {
	const controls = await drawEntry(TooltipOnControls, {});
	const { act, find } = controls;
	return {
		...controls,
		isOpen: (name: string) => find(`tip ${name}`) !== undefined,
		/** Long enough for focus that moved to open what it opens. */
		settle: () => act(() => new Promise((resolve) => setTimeout(resolve, 30))),
	};
}

describe("Tooltip.Trigger on a control of the app", () => {
	it("tells of a disabled toolbar button too, for the mouse and the arrows, and presses nothing", async () => {
		const { hover, click, focus, press, settle, isOpen, told } = await draw();
		await hover("save");
		expect(isOpen("save")).toBe(true);
		await click("save");
		expect(isOpen("save")).toBe(false);
		await focus("bold");
		await press("Right");
		await settle();
		expect(isOpen("save")).toBe(true);
		expect(told()).not.toContain("save");
	});

	it.each([
		{ kind: "popover", trigger: "filters", popup: "panel", inside: "apply" },
		{ kind: "menu", trigger: "sort", popup: "orders", inside: "orders" },
	])(
		"on a $kind's trigger closes for the press that opens that, which gets focus",
		async ({ trigger, popup, inside }) => {
			const { hover, click, isOpen, linesOf, focused, told } = await draw();
			await hover(trigger);
			expect(isOpen(trigger)).toBe(true);
			await click(trigger);
			expect(isOpen(trigger)).toBe(false);
			expect(linesOf(popup)).not.toBeNull();
			expect(focused()).toBe(inside);
			expect(told()).toEqual([
				`${trigger} tip:true:trigger-hover`,
				`${trigger} tip:false:trigger-press`,
				`${trigger}:true:trigger-press`,
			]);
		},
	);

	it("in a popover opens for the focus that a key's opening gives, and for none that a click gives", async () => {
		const { focus, press, click, settle, isOpen, focused } = await draw();
		await focus("filters");
		await press("Enter");
		await settle();
		expect(focused()).toBe("apply");
		expect(isOpen("apply")).toBe(true);
		await press("Escape");
		await press("Escape");
		await click("filters");
		await settle();
		expect(focused()).toBe("apply");
		expect(isOpen("apply")).toBe(false);
	});

	it.each([
		{ around: "a popover", trigger: "filters", name: "done", popup: "panel" },
		{ around: "a dialog", trigger: "rename", name: "ok", popup: "dialog" },
	])(
		"in $around closes alone on Escape, and that on the next",
		async ({ trigger, name, popup }) => {
			const { focus, press, settle, isOpen, linesOf, focused } = await draw();
			await focus(trigger);
			await press("Enter");
			await focus(name);
			await settle();
			expect(isOpen(name)).toBe(true);
			await press("Escape");
			expect(isOpen(name)).toBe(false);
			expect(linesOf(popup)).not.toBeNull();
			expect(focused()).toBe(name);
			await press("Escape");
			expect(linesOf(popup)).toBeNull();
			expect(focused()).toBe(trigger);
		},
	);

	it("on a Popover.Close closes the popover with it, from the mouse and a key", async () => {
		const { click, hover, focus, press, linesOf, isOpen, focused } = await draw();
		await click("filters");
		await hover("done");
		await click("done");
		expect([linesOf("panel"), isOpen("done")]).toEqual([null, false]);
		await click("filters");
		await focus("done");
		await press("Enter");
		expect([linesOf("panel"), isOpen("done")]).toEqual([null, false]);
		expect(focused()).toBe("filters");
	});

	it("that goes with the focus as its popover closes makes Svelte warn of nothing", async () => {
		const warned = vi.spyOn(console, "warn").mockImplementation(() => {});
		onTestFinished(() => warned.mockRestore());
		const { click, focus, press, settle, linesOf } = await draw();
		await click("filters");
		await focus("done");
		await press("Enter");
		await settle();
		expect(linesOf("panel")).toBeNull();
		expect(warned).not.toHaveBeenCalled();
	});
});
