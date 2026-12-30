import { describe, expect, it } from "vitest";

import { drawEntry } from "../../kit/kit-entry.js";
import PopoverWithPopups from "./fixtures/popover-with-popups.svelte";

async function draw() {
	const popover = await drawEntry(PopoverWithPopups, {});
	const { click, told, linesOf } = popover;
	await click("trigger");
	told();
	return { ...popover, isOpen: (id = "popup") => linesOf(id) !== null };
}

describe("Popover.Popup", () => {
	it.each([
		{ kind: "select", trigger: "size", popup: "sizes", item: "large" },
		{ kind: "menu", trigger: "more", popup: "actions", item: "reset" },
		{ kind: "combobox", trigger: "color", popup: "colors", item: "color Blue" },
	])(
		"stays open with a $kind in it: for its press, its item and its Escape",
		async ({ kind, trigger, popup, item }) => {
			const { click, press, focused, isOpen, told } = await draw();
			await click(trigger);
			expect([isOpen(), isOpen(popup)]).toEqual([true, true]);
			await click(item);
			expect([isOpen(), isOpen(popup)]).toEqual([true, false]);
			expect(focused()).toBe(trigger);
			expect(
				told()
					.filter((entry) => entry.startsWith(kind))
					.at(-1),
			).toBe(`${kind}:false:item-press`);
			await click(trigger);
			await press("Escape");
			expect([isOpen(), isOpen(popup)]).toEqual([true, false]);
			expect(focused()).toBe(trigger);
		},
	);

	it("closes a tooltip in it first on Escape, and stays open as the mouse goes onto that", async () => {
		const { act, hover, press, isOpen, told } = await draw();
		await hover("help");
		expect(isOpen("tip")).toBe(true);
		await hover("tip", 3);
		await act(() => new Promise((resolve) => setTimeout(resolve, 80)));
		expect([isOpen(), isOpen("tip")]).toEqual([true, true]);
		told();
		await press("Escape");
		expect([isOpen(), isOpen("tip")]).toEqual([true, false]);
		await press("Escape");
		expect(told()).toEqual(["tooltip:false:escape-key", "popover:false:escape-key"]);
	});

	it("that hover opened closes once the mouse left it and a tooltip in it", async () => {
		const { act, hover, press, isOpen } = await draw();
		const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 80)));
		await press("Escape");
		await hover("page", 45);
		await hover("trigger");
		await hover("popup", 2);
		await hover("help");
		expect([isOpen(), isOpen("tip")]).toEqual([true, true]);
		await hover("page", 45);
		await settle();
		expect([isOpen(), isOpen("tip")]).toEqual([false, false]);
	});

	it("leaves a slider in it its arrows and its drag, also out of the popup", async () => {
		const { focus, press, hold, moveTo, letGo, isOpen, told } = await draw();
		await focus("thumb");
		await press("Right");
		expect(told()).toEqual(["21"]);
		await hold("slider", { dx: 5 });
		await moveTo("page", { dx: 40, dy: 16 });
		await letGo("page", { dx: 40, dy: 16 });
		expect(told().at(-1)).toBe("100");
		expect(isOpen()).toBe(true);
	});
});
