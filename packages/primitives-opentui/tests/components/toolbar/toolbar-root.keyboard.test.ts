import { describe, expect, it } from "vitest";

import { drawToolbar } from "../../kit/kit-toolbar.js";

const ORDER = ["Undo", "Redo", "Bold", "Left", "Right", "Help", "Size"];
const EMPTY = { input: { defaultValue: "" } };

describe("Toolbar's keys", () => {
	it.each([
		{ orientation: "horizontal", direction: "ltr", onward: "Right", back: "Left" },
		{ orientation: "horizontal", direction: "rtl", onward: "Left", back: "Right" },
		{ orientation: "vertical", direction: "ltr", onward: "Down", back: "Up" },
		{ orientation: "vertical", direction: "rtl", onward: "Down", back: "Up" },
	] as const)(
		"move through every item with $onward and $back when it is $orientation in $direction text",
		async ({ orientation, direction, onward, back }) => {
			const { visit, press, focused } = await drawToolbar({
				...EMPTY,
				root: { orientation },
				direction,
			});
			expect(await visit("Undo", onward, 7)).toEqual([...ORDER.slice(1), "Undo"]);
			expect(await visit("Undo", back, 7)).toEqual(ORDER.toReversed());
			for (const key of orientation === "vertical"
				? (["Left", "Right"] as const)
				: (["Up", "Down"] as const)) {
				await press(key);
				expect(focused()).toBe("Undo");
			}
		},
	);

	it("stop at the ends without `loopFocus`", async () => {
		const { visit } = await drawToolbar({ ...EMPTY, root: { loopFocus: false } });
		expect(await visit("Undo", "Left", 1)).toEqual(["Undo"]);
		expect(await visit("Size", "Right", 1)).toEqual(["Size"]);
	});

	it("leave Home, End and an arrow with another key held to the app", async () => {
		const { focus, press, focused } = await drawToolbar();
		await focus("Redo");
		await press("Home");
		await press("End");
		await press("Right", { ctrl: true });
		await press("Right", { shift: true });
		expect(focused()).toBe("Redo");
	});

	it("are the app's when it stops them on an item", async () => {
		const { visit } = await drawToolbar({
			tools: [
				{ name: "Undo", props: { onKeyDown: (key) => key.stopPropagation() } },
				{ name: "Redo", props: { onKeyDown: (key) => key.preventSohedraHandler() } },
			],
		});
		expect(await visit("Undo", "Right", 1)).toEqual(["Undo"]);
		expect(await visit("Redo", "Right", 1)).toEqual(["Redo"]);
	});

	it("reach a disabled item, but pass one that isn't `focusableWhenDisabled` and a toggle", async () => {
		const { visit } = await drawToolbar({
			tools: [
				{ name: "Undo" },
				{ name: "Redo", props: { disabled: true } },
				{ name: "Cut", props: { disabled: true, focusableWhenDisabled: false } },
				{ name: "Copy", props: { focusableWhenDisabled: false } },
			],
			left: { disabled: true },
			input: { disabled: true, focusableWhenDisabled: false },
		});
		expect(await visit("Undo", "Right", 6)).toEqual([
			"Redo",
			"Copy",
			"Bold",
			"Right",
			"Help",
			"Undo",
		]);
	});

	it("follow tools that come, go and move", async () => {
		const { props, act, press, focus, focused } = await drawToolbar();
		await focus("Undo");
		props.tools = [{ name: "Redo" }, { name: "Undo" }, { name: "Cut" }];
		await act();
		await press("Right");
		expect(focused()).toBe("Cut");
		props.tools = [{ name: "Undo" }, { name: "Cut" }];
		await act();
		await press("Left");
		expect(focused()).toBe("Undo");
	});
});

describe("Tab", () => {
	it("stops once at the toolbar, at the item that had focus last", async () => {
		const { focus, press, focused } = await drawToolbar();
		await focus("before");
		await press("Tab");
		expect(focused()).toBe("Undo");
		await press("Right");
		await press("Tab");
		expect(focused()).toBe("after");
		await press("Tab", { shift: true });
		expect(focused()).toBe("Redo");
	});

	it("stops at a tool that comes later with the focus", async () => {
		const { props, act, focus, press, focused } = await drawToolbar();
		props.tools = [{ name: "Undo" }, { name: "Redo" }, { name: "Cut", props: { focused: true } }];
		await act();
		expect(focused()).toBe("Cut");
		await focus("before");
		await press("Tab");
		expect(focused()).toBe("Cut");
		await press("Left");
		expect(focused()).toBe("Redo");
	});

	it("passes a first item that takes no focus, and one that is turned off later", async () => {
		const { props, act, focus, press, focused } = await drawToolbar({
			tools: [
				{ name: "Undo", props: { disabled: true, focusableWhenDisabled: false } },
				{ name: "Redo" },
			],
		});
		await focus("before");
		await press("Tab");
		expect(focused()).toBe("Redo");
		props.tools = [
			{ name: "Undo" },
			{ name: "Redo", props: { disabled: true, focusableWhenDisabled: false } },
		];
		await act();
		await focus("before");
		await press("Tab");
		expect(focused()).toBe("Undo");
	});
});
