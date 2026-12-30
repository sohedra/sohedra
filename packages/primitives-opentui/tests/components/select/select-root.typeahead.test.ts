import type { ComponentProps } from "svelte";
import { describe, expect, it } from "vitest";

import { drawSelect, focusClosed } from "../../kit/kit-select.svelte.js";
import SelectApp from "./fixtures/select-app.svelte";

const items = (...labels: string[]) =>
	labels.map((label) => ({ value: label.toLowerCase(), label }));
const off = { props: { disabled: true } };

type AppProps = ComponentProps<typeof SelectApp>;

/** The app with focus on its closed trigger, its items ready to be typed. */
async function drawClosed(props: AppProps) {
	const select = await drawSelect(SelectApp, props);
	await focusClosed(select);
	return select;
}

/** The app with its select opened by Enter. */
async function drawOpen(props: AppProps) {
	const select = await drawSelect(SelectApp, props);
	await select.focus("trigger");
	await select.press("Enter");
	select.log.length = 0;
	return select;
}

describe("Select.Root", () => {
	describe("a name typed on the closed trigger", () => {
		it("chooses its item without opening, also right after the popup closed", async () => {
			const { log, press, type, listed, label } = await drawOpen({
				items: items("Apple", "Banana"),
			});
			await press("Escape");
			log.length = 0;
			await type("b");
			expect(label()).toBe("banana");
			expect(listed()).toBeNull();
			expect(log).toEqual(['"banana":none']);
		});

		it("can have a Space, which doesn't open the select", async () => {
			const { log, act, keys, label } = await drawClosed({
				items: items("New York", "New Zealand"),
			});
			// All at once: a typed name lasts less than a second, and a busy computer draws slowly.
			await act(() => {
				for (const key of "new z") {
					keys.pressKey(key);
				}
			});
			expect(label()).toBe("new zealand");
			expect(log.filter((entry) => entry.startsWith("true"))).toEqual([]);
		});

		it("doesn't begin with the Space that opens, also where an item's text does", async () => {
			const { log, press } = await drawClosed({ items: items(" Apple", "Banana") });
			await press("Space");
			expect(log).toEqual(["true:trigger-press"]);
		});

		it("is a new one once focus has left the select", async () => {
			const { focus, type, label } = await drawClosed({
				items: items("Apple", "Banana", "Avocado"),
			});
			await type("b");
			expect(label()).toBe("banana");
			await focus("after");
			await focus("trigger");
			await type("a");
			expect(label()).toBe("avocado");
		});

		it("is a new one after a pause", async () => {
			const { act, type, label } = await drawClosed({ items: items("Berlin", "Athens", "Bern") });
			await type("ber");
			expect(label()).toBe("berlin");
			// A typed name ends 750 ms after its last letter.
			await act(() => new Promise((resolve) => setTimeout(resolve, 800)));
			await type("a");
			expect(label()).toBe("athens");
		});

		it("passes disabled items over", async () => {
			const [apricot, avocado] = items("Apricot", "Avocado");
			const { type, label } = await drawClosed({ items: [{ ...apricot!, ...off }, avocado!] });
			await type("a");
			expect(label()).toBe("avocado");
		});

		it("chooses nothing when only a disabled item has it", async () => {
			const [cherry, banana] = items("Cherry", "Banana");
			const { log, type } = await drawClosed({ items: [cherry!, { ...banana!, ...off }] });
			await type("b");
			expect(log).toEqual([]);
		});

		it("goes to the next match with the same letter again, past a disabled double letter", async () => {
			const [aaron, ...others] = items("Aaron", "Ada", "Alan");
			const { type, label } = await drawClosed({ items: [{ ...aaron!, ...off }, ...others] });
			await type("a");
			expect(label()).toBe("ada");
			await type("a");
			expect(label()).toBe("alan");
			await type("a");
			expect(label()).toBe("ada");
		});

		it("is searched from the value the app set", async () => {
			const { props, act, type, label } = await drawClosed({
				value: "dog",
				items: items("Car", "Cat", "Dog"),
			});
			props.value = "car";
			await act();
			await type("c");
			expect(label()).toBe("cat");
			await type("a");
			expect(label()).toBe("cat");
		});

		it("is searched from the first item once the app has set the value back", async () => {
			const { app, act, focus, type, label } = await drawClosed({ items: items("A1", "A2") });
			await type("a");
			expect(label()).toBe("a1");
			await focus("after");
			await act(() => app.setValue(null));
			await focus("trigger");
			await type("a");
			expect(label()).toBe("a1");
		});

		it("is matched with an item's `label` when its text is another", async () => {
			const { type, label } = await drawClosed({
				items: [
					{ value: "us", label: "1. States", props: { label: "United States" } },
					{ value: "fr", label: "2. Republic", props: { label: "France" } },
				],
			});
			await type("fr");
			expect(label()).toBe("fr");
		});

		it.each([
			{ name: "read-only", root: { readOnly: true } },
			{ name: "multiple", root: { multiple: true } },
		])("chooses nothing in a $name select", async ({ root }) => {
			const { log, type } = await drawClosed({ root });
			await type("b");
			expect(log).toEqual([]);
		});
	});

	describe("a name typed in the open popup", () => {
		it("moves the highlight and the focus to its item, and chooses nothing", async () => {
			const { log, type, highlighted, chosen, focused } = await drawOpen({});
			await type("ch");
			expect(highlighted()).toEqual(["Cherry"]);
			expect(focused()).toBe("item Cherry");
			expect(chosen()).toEqual([]);
			expect(log).toEqual([]);
		});

		it("is a new one, whatever was typed on the trigger just before", async () => {
			const { type, press, highlighted, label } = await drawClosed({});
			await type("b");
			expect(label()).toBe("banana");
			await press("Down");
			await type("c");
			expect(highlighted()).toEqual(["Cherry"]);
		});

		it("scrolls a long list to its item", async () => {
			const rows = Array.from({ length: 26 }, (_, i) => `${String.fromCharCode(65 + i)} row`);
			const { type, highlighted, listed } = await drawOpen({
				items: items(...rows),
				list: { maxHeight: 4 },
			});
			await type("t");
			expect(highlighted()).toEqual(["T row"]);
			expect(listed()).toHaveLength(4);
		});

		it("is matched with an item's `label` when its text is another", async () => {
			const { type, highlighted } = await drawOpen({
				items: [
					{ value: "us", label: "Option 1", props: { label: "United States" } },
					{ value: "fr", label: "Option 2", props: { label: "France" } },
				],
			});
			await type("fr");
			expect(highlighted()).toEqual(["Option 2"]);
		});

		it("is matched with what ItemText shows, without the mark beside it", async () => {
			const { type, highlighted } = await drawOpen({ value: "banana" });
			await type("c");
			await type("h");
			expect(highlighted()).toEqual(["Cherry"]);
			await type("e");
			expect(highlighted()).toEqual(["Cherry"]);
		});

		it("passes disabled items over", async () => {
			const [apricot, banana, avocado] = items("Apricot", "Banana", "Avocado");
			const { type, highlighted } = await drawOpen({
				items: [{ ...apricot!, ...off }, banana!, avocado!],
			});
			await type("a");
			expect(highlighted()).toEqual(["Avocado"]);
		});

		it("can have a Space, which presses no item", async () => {
			const { log, type, focused } = await drawOpen({ items: items("Item One", "Item Two") });
			await type("item t");
			expect(focused()).toBe("item Item Two");
			expect(log).toEqual([]);
		});

		it("that ends with a Space leaves the item found to a press", async () => {
			const { log, type, click, label } = await drawOpen({ items: items("Item One", "Item Two") });
			await type("item ");
			await click("item Item Two");
			expect(label()).toBe("item two");
			expect(log).toEqual(['"item two":item-press', "false:item-press"]);
		});

		it("moves the highlight in a read-only select too, and chooses nothing", async () => {
			const { log, type, highlighted } = await drawOpen({ root: { readOnly: true } });
			await type("b");
			expect(highlighted()).toEqual(["Banana"]);
			expect(log).toEqual([]);
		});
	});
});
