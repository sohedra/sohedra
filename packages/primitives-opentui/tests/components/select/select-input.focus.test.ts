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

	it.each([undefined, false])(
		"closes with Shift+Tab, back to the trigger with `finalFocus={%s}`",
		async (finalFocus) => {
			const { log, click, press, listed, focused } = await drawSearch({ popup: { finalFocus } });
			await click("trigger");
			await press("Tab", { shift: true });
			expect(listed()).toBeNull();
			expect(focused()).toBe("trigger");
			expect(log.at(-1)).toBe("false:focus-out");
		},
	);

	it("keeps focus when the app cancels that close", async () => {
		const { click, press, listed, focused } = await drawSearch({
			root: { onOpenChange: (open, details) => !open && details.cancel() },
		});
		await click("trigger");
		await press("Tab", { shift: true });
		expect(listed()).not.toBeNull();
		expect(focused()).toBe("input");
	});

	it("gives focus back to the trigger once Enter chose a match", async () => {
		const { log, openWith, type, press, listed, label, focused } = await drawSearch();
		await openWith("Enter");
		await type("jap");
		await press("Down");
		log.length = 0;
		await press("Enter");
		expect(listed()).toBeNull();
		expect(label()).toBe("Japan");
		expect(focused()).toBe("trigger");
		expect(log).toEqual(['"jp":item-press', "false:item-press", '"":popup-close']);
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

		it("without a moment elsewhere when the list or an item is pressed", async () => {
			const left: string[] = [];
			const { click, act, mouse, boxOf, chosen } = await drawSearch({
				root: several,
				input: { onBlur: () => void left.push("blur") },
			});
			await click("trigger");
			await click("item France");
			const [x, y, width] = boxOf("list");
			await act(() => mouse.click(x + width - 1, y));
			expect(chosen()).toContain("France");
			expect(left).toEqual([]);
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

		it("but not from another control in the popup", async () => {
			const { click, focus, hover, focused } = await drawSearch({ nested: true });
			await click("trigger");
			await focus("region");
			await hover("search");
			expect(focused()).toBe("region");
		});

		it("but not once the popup is closed and only kept mounted", async () => {
			const { click, press, hover, focused } = await drawSearch({
				root: { onOpenChange: (open, details) => !open && details.preventUnmountOnClose() },
			});
			await click("trigger");
			await press("Escape");
			await hover("search");
			expect(focused()).toBe("trigger");
		});

		it("but not from the popup of a select in it", async () => {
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

		it("again once the field is pressed, though an item is too", async () => {
			const { click, press, highlighted, linesOf } = await drawSearch();
			await click("trigger");
			await press("Down");
			expect(linesOf("ring")).toEqual([":"]);
			await click("input");
			expect(highlighted()).toEqual(["Australia"]);
			expect(linesOf("ring")).toEqual(["?"]);
		});

		it("again once the mouse moves over the list or the field", async () => {
			const { click, press, hover, linesOf } = await drawSearch();
			await click("trigger");
			await press("Down");
			expect(linesOf("ring")).toEqual([":"]);
			await hover("item France");
			expect(linesOf("ring")).toEqual(["?"]);
			await press("Down");
			expect(linesOf("ring")).toEqual([":"]);
			await hover("input");
			expect(linesOf("ring")).toEqual(["?"]);
		});

		it("not while another control in the popup has focus", async () => {
			const { click, press, focused, linesOf } = await drawSearch({ nested: true });
			await click("trigger");
			expect(linesOf("ring")).toEqual(["?"]);
			await press("Tab");
			expect(focused()).toBe("region");
			expect(linesOf("ring")).toEqual([":"]);
		});

		it("not after a letter typed on the trigger highlighted a match", async () => {
			const { click, focus, type, highlighted, linesOf } = await drawSearch({
				root: { modal: false },
				provider: { autoHighlight: true },
			});
			await click("trigger");
			await focus("trigger");
			await type("j");
			expect(highlighted()).toEqual(["Japan"]);
			expect(linesOf("ring")).toEqual([":"]);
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

	it("takes no focus and no text while it is disabled itself", async () => {
		const { click, focus, type, textIn, focused, label } = await drawSearch({
			input: { disabled: true },
		});
		await click("trigger");
		await focus("input");
		expect(focused()).not.toBe("input");
		await type("j");
		expect(textIn("input")).toBe("");
		await click("item France");
		expect(label()).toBe("France");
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
