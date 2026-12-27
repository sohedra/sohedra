import { describe, expect, it } from "vitest";

import { drawSearch } from "../../kit/kit-search.js";

const several = { multiple: true };

describe("Select.Input", () => {
	it.each([
		{ name: "a modal", modal: true },
		{ name: "any other", modal: false },
	])("goes on past the popup of $name select on Tab, and closes it", async ({ modal }) => {
		const { log, openWith, press, listed, focused } = await drawSearch({
			root: { modal },
			provider: { defaultValue: "a" },
		});
		await openWith("Enter");
		await press("Tab");
		expect(focused()).toBe("after");
		expect(listed()).toBeNull();
		expect(log).toContain("false:focus-out");
	});

	describe("Escape", () => {
		it("closes the popup and gives focus back to the trigger", async () => {
			const { log, click, type, press, listed, focused } = await drawSearch();
			await click("trigger");
			await type("ja");
			await press("Escape");
			expect(listed()).toBeNull();
			expect(focused()).toBe("trigger");
			expect(log).toContain("false:escape-key");
		});

		it("in a Dialog closes only the select", async () => {
			const { click, press, listed, linesOf, focused } = await drawSearch({ inDialog: true });
			await click("trigger");
			await press("Escape");
			expect(listed()).toBeNull();
			expect(focused()).toBe("trigger");
			expect(linesOf("dialog")).toEqual(["Country"]);
			await press("Escape");
			expect(linesOf("dialog")).toBeNull();
		});
	});

	describe("keeps focus", () => {
		it("when an item of a multiple select is pressed", async () => {
			const { click, chosen, focused } = await drawSearch({ root: several });
			await click("trigger");
			await click("item France");
			expect(chosen()).toEqual(["France"]);
			expect(focused()).toBe("input");
		});

		it("when the popup is pressed beside the list", async () => {
			const { act, mouse, click, boxOf, listed, focused } = await drawSearch();
			await click("trigger");
			const [x, y, width] = boxOf("popup");
			await act(() => mouse.click(x + width - 1, y));
			expect(listed()).not.toBeNull();
			expect(focused()).toBe("input");
		});

		it("while the mouse moves over the items", async () => {
			const { click, hover, highlighted, focused } = await drawSearch();
			await click("trigger");
			await hover("item France");
			expect(highlighted()).toEqual(["France"]);
			expect(focused()).toBe("input");
		});
	});

	describe("gets focus back", () => {
		it("when the popup is given it", async () => {
			const { click, focus, focused } = await drawSearch({ root: { modal: false } });
			await click("trigger");
			await focus("popup");
			expect(focused()).toBe("input");
		});

		it("when the mouse moves over the popup", async () => {
			const { click, focus, hover, focused } = await drawSearch({ root: { modal: false } });
			await click("trigger");
			await focus("trigger");
			await hover("item France");
			expect(focused()).toBe("input");
		});

		it("but not from a select in the popup that has it", async () => {
			const { click, focus, press, hover, focused, linesOf } = await drawSearch({ nested: true });
			await click("trigger");
			await focus("region");
			await press("Enter");
			expect(linesOf("regions")).not.toBeNull();
			const inRegions = focused();
			await hover("search");
			expect(focused()).toBe(inRegions);
		});
	});

	// The trigger opens on a finished press, so there is no popup yet to drag into.
	it.fails("keeps focus once a press on the trigger was dragged onto an item", async () => {
		const { act, mouse, boxOf, chosen, focused } = await drawSearch({ root: several });
		const [x, y] = boxOf("trigger");
		await act(() => mouse.pressDown(x, y));
		for (let row = 1; row <= 4; row++) {
			await act(() => mouse.moveTo(x + 4, y + row));
		}
		await act(() => mouse.release(x + 4, y + 4));
		expect(chosen()).toEqual(["France"]);
		expect(focused()).toBe("input");
	});

	describe("says that it is highlighted", () => {
		it("while no item is, once a key moved into the list and out again", async () => {
			const { click, press, linesOf } = await drawSearch();
			await click("trigger");
			expect(linesOf("ring")).toEqual(["?"]);
			await press("Down");
			expect(linesOf("ring")).toEqual([":"]);
			await press("Up");
			expect(linesOf("ring")).toEqual(["?"]);
		});

		it("not after an opening by a key, which highlights an item, and again after a click", async () => {
			const { openWith, press, click, linesOf } = await drawSearch({ value: "de" });
			await openWith("Down");
			expect(linesOf("ring")).toEqual([":"]);
			await press("Escape");
			await click("trigger");
			expect(linesOf("ring")).toEqual(["?"]);
		});
	});

	it("takes no text while the select is disabled, and neither does Clear", async () => {
		const { click, focus, type, textIn, linesOf, focused, queries } = await drawSearch({
			open: true,
			root: { disabled: true },
			provider: { defaultValue: "ja" },
		});
		await focus("input");
		expect(focused()).not.toBe("input");
		await type("p");
		expect(textIn("input")).toBe("ja");
		expect(linesOf("clear")).toEqual(["-"]);
		await click("clear");
		expect(textIn("input")).toBe("ja");
		expect(queries()).toEqual([]);
	});

	it("runs the app's own handlers beside its own", async () => {
		const heard: string[] = [];
		const { click, type, press, found } = await drawSearch({
			input: {
				onFocus: () => void heard.push("focus"),
				onBlur: () => void heard.push("blur"),
				onKeyDown: () => void heard.push("key"),
				onInput: (text) => void heard.push(`input:${text}`),
			},
		});
		await click("trigger");
		await type("j");
		await press("Escape");
		expect(heard).toEqual(expect.arrayContaining(["focus", "key", "input:j", "blur"]));
		await click("trigger");
		await type("j");
		expect(found()).toEqual(["Japan"]);
	});
});
