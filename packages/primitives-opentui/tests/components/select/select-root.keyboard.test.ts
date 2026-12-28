import type { KeyEvent } from "@opentui/core";
import type { SohedraEvent } from "@sohedra/primitives-core/foundation/kernel";
import type { ComponentProps } from "svelte";
import { describe, expect, it } from "vitest";

import { drawSelect } from "../../kit/kit-select.svelte.js";
import SelectApp from "./fixtures/select-app.svelte";
import SelectWithControls from "./fixtures/select-with-controls.svelte";

const items = (...labels: string[]) =>
	labels.map((label) => ({ value: label.toLowerCase(), label }));
const LINES = Array.from({ length: 30 }, (_, index) => ({ value: index, label: `Line ${index}` }));
const long = { items: LINES, list: { maxHeight: 5 } };
const off = { props: { disabled: true } };

/** The app with its select opened by Enter, which highlights the first item or the chosen one. */
async function drawOpen(props: ComponentProps<typeof SelectApp> = {}) {
	const select = await drawSelect(SelectApp, props);
	await select.focus("trigger");
	await select.press("Enter");
	select.log.length = 0;
	return select;
}

describe("Select.Root", () => {
	describe("an arrow", () => {
		it("moves the highlight and the focus by one item, from the one it opened on", async () => {
			const { press, highlighted, focused } = await drawOpen({ value: "banana" });
			await press("Down");
			expect(highlighted()).toEqual(["Cherry"]);
			expect(focused()).toBe("item Cherry");
			await press("Up");
			await press("Up");
			expect(highlighted()).toEqual(["Apple"]);
			expect(focused()).toBe("item Apple");
		});

		it("stops at the first and at the last item", async () => {
			const { press, highlighted, listed } = await drawOpen();
			await press("Up");
			expect(highlighted()).toEqual(["Apple"]);
			for (let i = 0; i < 4; i++) {
				await press("Down");
			}
			expect(highlighted()).toEqual(["Cherry"]);
			expect(listed()).not.toBeNull();
		});

		it("stays on the only item", async () => {
			const { press, highlighted, focused } = await drawOpen({ items: items("Apple") });
			await press("Down");
			await press("Up");
			expect(highlighted()).toEqual(["Apple"]);
			expect(focused()).toBe("item Apple");
		});

		it("passes a group's label and a separator", async () => {
			const { press, listed, highlighted } = await drawOpen({
				groups: [
					{ name: "Fruit", items: items("Apple", "Banana") },
					{ name: "Vegetables", items: items("Carrot", "Leek") },
				],
			});
			expect(listed()).toContain("----");
			await press("Down");
			expect(highlighted()).toEqual(["Banana"]);
			await press("Down");
			expect(highlighted()).toEqual(["Carrot"]);
			await press("End");
			expect(highlighted()).toEqual(["Leek"]);
			await press("Home");
			expect(highlighted()).toEqual(["Apple"]);
		});

		it("goes on correctly after the app took items away just after the opening", async () => {
			const { props, act, press, focused } = await drawOpen({
				items: items("Copy", "Cut", "Paste", "Paste as text", "Delete", "Share"),
			});
			props.items = items("Copy", "Delete", "Share");
			await act();
			await press("Down");
			expect(focused()).toBe("item Delete");
			await press("Down");
			await press("Down");
			expect(focused()).toBe("item Share");
		});

		it("on another control in the popup goes back to the items", async () => {
			const { focus, press, focused } = await drawOpen({ value: "apple", popupButton: true });
			await focus("clear all");
			expect(focused()).toBe("clear all");
			await press("Down");
			expect(focused()).toBe("item Apple");
			await press("Down");
			expect(focused()).toBe("item Banana");
		});
	});

	describe("on another control in the popup", () => {
		it("a letter goes to the item it names", async () => {
			const { focus, type, focused } = await drawOpen({ popupButton: true });
			await focus("clear all");
			await type("c");
			expect(focused()).toBe("item Cherry");
		});

		it("Enter presses that control alone", async () => {
			const { log, focus, press, focused } = await drawOpen({ popupButton: true });
			await focus("clear all");
			await press("Enter");
			expect(focused()).toBe("clear all");
			expect(log).toEqual(["pressed:clear all"]);
		});

		it("Shift+Tab closes the select and returns focus to the trigger", async () => {
			const { log, focus, press, focused } = await drawOpen({ popupButton: true });
			await focus("clear all");
			await press("Tab", { shift: true });
			expect(focused()).toBe("trigger");
			expect(log).toEqual(["false:focus-out"]);
		});
	});

	it("leaves an arrow to a control in the popup that uses it", async () => {
		const { click, focus, press, focused, highlighted, textIn } = await drawSelect(
			SelectWithControls,
			{},
		);
		await click("trigger");
		await focus("new");
		await press("Down");
		expect(focused()).toBe("old");
		await focus("amount");
		await press("Up");
		expect(textIn("amount")).toBe("6");
		expect(focused()).toBe("amount");
		await focus("last digit");
		await press("Home");
		expect(focused()).toBe("first digit");
		expect(highlighted()).toEqual([]);
	});

	it("leaves what is typed to a text field in the popup, and takes its arrows", async () => {
		const { click, focus, press, type, focused, textIn, linesOf } = await drawSelect(
			SelectWithControls,
			{},
		);
		await click("trigger");
		await focus("note");
		await type("no size");
		expect(textIn("note")).toBe("no size");
		await focus("first digit");
		await type("ns");
		expect(linesOf("code")).toEqual(["n", "s"]);
		expect(focused()).toBe("last digit");
		await focus("note");
		await press("Down");
		expect(focused()).toBe("item Name");
	});

	describe("a Space", () => {
		it("on the popup itself leaves the next one to choose an item", async () => {
			const select = await drawSelect(SelectApp, {});
			await select.click("trigger");
			await select.press("Space");
			await select.press("Down");
			await select.press("Space");
			expect(select.label()).toBe("apple");
			expect(select.listed()).toBeNull();
		});

		it("on a disabled item leaves the next one to choose an item", async () => {
			const [apple, banana, cherry] = items("Apple", "Banana", "Cherry");
			const select = await drawOpen({ items: [apple!, { ...banana!, ...off }, cherry!] });
			await select.press("Down");
			expect(select.focused()).toBe("item Banana");
			await select.press("Space");
			await select.press("Down");
			await select.press("Space");
			expect(select.label()).toBe("cherry");
		});

		it("that chooses an item is no part of the name typed right after it", async () => {
			const { press, type, chosen, highlighted } = await drawOpen({ root: { multiple: true } });
			await press("Space");
			await type("c");
			expect(chosen()).toEqual(["Apple"]);
			expect(highlighted()).toEqual(["Cherry"]);
		});

		it("on a disabled item is no part of the name typed right after it", async () => {
			const [apple, banana, cherry] = items("Apple", "Banana", "Cherry");
			const select = await drawOpen({ items: [apple!, { ...banana!, ...off }, cherry!] });
			await select.press("Down");
			await select.press("Space");
			await select.type("c");
			expect(select.highlighted()).toEqual(["Cherry"]);
		});

		it("chooses or gives up an item each time, however fast they come", async () => {
			const { press, chosen } = await drawOpen({ root: { multiple: true } });
			const seen: unknown[] = [];
			for (let i = 0; i < 4; i++) {
				await press("Space");
				seen.push(chosen());
			}
			expect(seen).toEqual([["Apple"], [], ["Apple"], []]);
		});
	});

	it("follows keys that come all at once", async () => {
		const { act, setup, label } = await drawOpen({});
		await act(() => setup.renderer.stdin.emit("data", Buffer.from("\u001b[B\u001b[B\r")));
		expect(label()).toBe("cherry");
	});

	describe("a long list", () => {
		it("scrolls only as far as the highlighted item needs, both ways", async () => {
			const { press, listed, highlighted } = await drawOpen(long);
			const first = () => listed()![0]!.replace("›", "").trim();
			for (let i = 0; i < 4; i++) {
				await press("Down");
			}
			expect(highlighted()).toEqual(["Line 4"]);
			expect(first()).toBe("Line 0");
			await press("Down");
			expect(highlighted()).toEqual(["Line 5"]);
			expect(first()).toBe("Line 1");
			for (let i = 0; i < 4; i++) {
				await press("Up");
			}
			expect(highlighted()).toEqual(["Line 1"]);
			expect(first()).toBe("Line 1");
			await press("Up");
			expect(first()).toBe("Line 0");
		});

		it("goes to its last and first item with End and Home", async () => {
			const { press, listed, highlighted, focused } = await drawOpen(long);
			await press("End");
			expect(highlighted()).toEqual(["Line 29"]);
			expect(listed()).toHaveLength(5);
			expect(focused()).toBe("item Line 29");
			await press("Home");
			expect(highlighted()).toEqual(["Line 0"]);
			expect(focused()).toBe("item Line 0");
		});
	});

	it("goes to disabled items with Home and End too", async () => {
		const [apple, banana, cherry] = items("Apple", "Banana", "Cherry");
		const { press, highlighted } = await drawOpen({
			items: [{ ...apple!, ...off }, banana!, { ...cherry!, ...off }],
		});
		expect(highlighted()).toEqual(["Banana"]);
		await press("End");
		expect(highlighted()).toEqual(["Cherry"]);
		await press("Home");
		expect(highlighted()).toEqual(["Apple"]);
	});

	it.each(["Enter", "Space"] as const)(
		"chooses the highlighted item once with %s, and gives focus back to the trigger",
		async (key) => {
			const { log, press, listed, label, focused } = await drawOpen();
			await press("Down");
			await press(key);
			expect(listed()).toBeNull();
			expect(label()).toBe("banana");
			expect(focused()).toBe("trigger");
			expect(log).toEqual(['"banana":item-press', "false:item-press"]);
		},
	);

	it("chooses nothing with Enter on a disabled item, and stays open", async () => {
		const [apple, banana] = items("Apple", "Banana");
		const { log, press, listed, highlighted } = await drawOpen({
			items: [apple!, { ...banana!, ...off }],
		});
		await press("Down");
		expect(highlighted()).toEqual(["Banana"]);
		await press("Enter");
		await press("Space");
		expect(listed()).not.toBeNull();
		expect(log).toEqual([]);
	});

	it("runs the app's own key handlers of the item and the popup before its own", async () => {
		const heard: string[] = [];
		const select = await drawSelect(SelectApp, {
			popup: { onKeyDown: () => void heard.push(`popup:${select.focused()}`) },
			items: items("Apple", "Banana").map((item) => ({
				...item,
				props: { onKeyDown: () => void heard.push(`${item.label}:${select.focused()}`) },
			})),
		});
		await select.focus("trigger");
		await select.press("Enter");
		await select.press("Down");
		expect(heard[0]).toBe("Apple:item Apple");
		expect(select.focused()).toBe("item Banana");
		await select.focus("popup");
		heard.length = 0;
		await select.press("Down");
		expect(heard).toEqual(["popup:popup"]);
		expect(select.focused()).toBe("item Apple");
	});

	describe("the app's own key handler", () => {
		type Heard = SohedraEvent<KeyEvent>;
		const prevents = { onKeyDown: (event: Heard) => event.preventSohedraHandler() };
		const preventsDefault = { onKeyDown: (event: Heard) => event.preventDefault() };
		const stops = { onKeyDown: (event: Heard) => event.stopPropagation() };
		/** The app opened on Apple, each item with `props`. */
		const drawWith = (props: object) =>
			drawOpen({ items: items("Apple", "Banana", "Cherry").map((item) => ({ ...item, props })) });

		it.each(["Down", "Space", "Enter"] as const)(
			"of an item keeps %s from the item and the list with `preventSohedraHandler`",
			async (key) => {
				const { log, press, focused } = await drawWith(prevents);
				await press(key);
				expect(focused()).toBe("item Apple");
				expect(log).toEqual([]);
			},
		);

		it("of an item keeps the keys from pressing it with `preventDefault`, not from moving on", async () => {
			const { log, press, type, focused } = await drawWith(preventsDefault);
			await press("Enter");
			await press("Space");
			expect(log).toEqual([]);
			await press("Down");
			expect(focused()).toBe("item Banana");
			await type("c");
			expect(focused()).toBe("item Cherry");
		});

		it("of an item keeps the keys from the list with `stopPropagation`, not from pressing it", async () => {
			const { press, type, focused, label } = await drawWith(stops);
			await press("Down");
			await type("c");
			expect(focused()).toBe("item Apple");
			await press("Enter");
			expect(label()).toBe("apple");
		});

		it("of a popup hears the keys of what is in it and can keep them from the list", async () => {
			const heard: string[] = [];
			const { focus, press, type, focused, label } = await drawOpen({
				popupButton: true,
				popup: {
					onKeyDown(event: Heard) {
						heard.push(event.name);
						event.preventSohedraHandler();
					},
				},
			});
			await press("Down");
			await type("c");
			expect(focused()).toBe("item Apple");
			await focus("clear all");
			await press("Down");
			expect(focused()).toBe("clear all");
			expect(heard).toEqual(["down", "c", "down"]);
			await focus("item Apple");
			await press("Enter");
			expect(label()).toBe("apple");
		});
	});

	describe("onItemHighlighted", () => {
		/** The app, with each highlight it was told of in `told`: the value, why, and its index. */
		async function draw(props: object = {}) {
			const told: [unknown, string, number][] = [];
			const onItemHighlighted = (value: unknown, details: { reason: string; index: number }) =>
				void told.push([value, details.reason, details.index]);
			const select = await drawSelect(SelectApp, { ...props, root: { onItemHighlighted } });
			return { ...select, told };
		}

		it("tells the value, the index and why, for each highlight and for none", async () => {
			const { told, focus, press, hover } = await draw();
			await focus("trigger");
			await press("Down");
			await press("Down");
			await hover("item Cherry");
			await hover("page", 30);
			await press("Up");
			await press("Escape");
			expect(told).toEqual([
				["apple", "none", 0],
				["banana", "keyboard", 1],
				["cherry", "pointer", 2],
				[undefined, "pointer", -1],
				["cherry", "keyboard", 2],
				[undefined, "none", -1],
			]);
		});

		it("tells of an item found by typing as of a key", async () => {
			const { told, focus, press, type } = await draw();
			await focus("trigger");
			await press("Down");
			told.length = 0;
			await type("b");
			expect(told).toEqual([["banana", "keyboard", 1]]);
		});
	});
});
