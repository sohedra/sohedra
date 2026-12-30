import { describe, expect, it } from "vitest";

import { drawToolbar } from "../../kit/kit-toolbar.js";

describe("Toolbar.Input", () => {
	it("starts with its `defaultValue`, and tells the app what is typed", async () => {
		const heard: string[] = [];
		const { focus, type, textIn } = await drawToolbar({
			input: { onInput: (value) => void heard.push(value) },
		});
		await focus("Size");
		await type("0");
		expect(textIn("Size")).toBe("120");
		expect(heard).toEqual(["120"]);
	});

	it.each([
		{ direction: "ltr", next: "Undo", previous: "Help" },
		{ direction: "rtl", next: "Help", previous: "Undo" },
	] as const)(
		"keeps an arrow until its caret is at that end of the text, in a $direction toolbar",
		async ({ direction, next, previous }) => {
			const { focus, press, focused, caretIn } = await drawToolbar({ direction });
			await focus("Size");
			await press("Left");
			await press("Left");
			expect([focused(), caretIn("Size")]).toEqual(["Size", 0]);
			await press("Left");
			expect(focused()).toBe(previous);
			await focus("Size");
			await press("Right");
			await press("Right");
			expect([focused(), caretIn("Size")]).toEqual(["Size", 2]);
			await press("Right");
			expect(focused()).toBe(next);
		},
	);

	it("is left at once by Up and Down in a vertical toolbar", async () => {
		const { focus, press, focused } = await drawToolbar({ root: { orientation: "vertical" } });
		await focus("Size");
		await press("Up");
		expect(focused()).toBe("Help");
		await focus("Size");
		await press("Left");
		await press("Down");
		expect(focused()).toBe("Undo");
	});

	it("has its text selected as an arrow comes to it, until focus goes on", async () => {
		const { visit, press, type, focus, focused, textIn, setup } = await drawToolbar();
		const isMarked = () =>
			setup
				.captureSpans()
				.lines.flatMap(({ spans }) => spans)
				.some(({ text, bg }) => text.includes("12") && bg.toInts()[3] !== 0);
		expect(await visit("Undo", "Left", 1)).toEqual(["Size"]);
		expect(isMarked()).toBe(true);
		await press("Tab");
		expect(isMarked()).toBe(false);
		expect(await visit("Undo", "Left", 3)).toEqual(["Size", "Size", "Help"]);
		expect(await visit("Help", "Right", 3)).toEqual(["Size", "Size", "Undo"]);
		await press("Left");
		await type("7");
		expect(textIn("Size")).toBe("7");
		await focus("Size");
		await press("Right");
		expect(focused()).toBe("Undo");
	});

	it("takes no text while it is disabled, though a key reaches it and leaves it", async () => {
		const { visit, type, paste, press, textIn, focused } = await drawToolbar({
			input: { disabled: true },
		});
		expect(await visit("Help", "Right", 1)).toEqual(["Size"]);
		await type("3");
		await press("Back");
		await paste("4");
		expect(textIn("Size")).toBe("12");
		await press("Tab");
		expect(focused()).toBe("after");
		expect(await visit("Size", "Left", 1)).toEqual(["Help"]);
	});

	it("takes no focus at all while it is disabled with `focusableWhenDisabled={false}`", async () => {
		const { props, act, focus, visit, focused } = await drawToolbar({
			input: { disabled: true, focusableWhenDisabled: false },
		});
		await focus("Size");
		expect(focused()).toBeNull();
		props.input = {};
		await act();
		expect(await visit("Help", "Right", 1)).toEqual(["Size"]);
	});

	it("gets no focus from a click while it is disabled, and does once it is enabled", async () => {
		const { props, act, focus, click, focused } = await drawToolbar({ input: { disabled: true } });
		await focus("Undo");
		await click("Size");
		expect(focused()).toBe("Undo");
		props.input = {};
		await act();
		await click("Size");
		expect(focused()).toBe("Size");
	});
});
