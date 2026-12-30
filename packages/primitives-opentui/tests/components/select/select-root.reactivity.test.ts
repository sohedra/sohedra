import type { ComponentProps } from "svelte";
import { describe, expect, it } from "vitest";

import { drawSelect, focusClosed } from "../../kit/kit-select.svelte.js";
import SelectApp from "./fixtures/select-app.svelte";
import SelectReorderedGroup from "./fixtures/select-reordered-group.svelte";

const items = (...labels: string[]) =>
	labels.map((label) => ({ value: label.toLowerCase(), label }));
const FRUIT = items("Apple", "Banana", "Cherry");
const several = { multiple: true };

/** The changes of the value in `log`. */
const changes = (log: string[]) => log.filter((entry) => !/^(true|false):/.test(entry));

/** The app with its select open, and what it told the app since then. */
async function drawOpen(props: ComponentProps<typeof SelectApp>) {
	const select = await drawSelect(SelectApp, { items: FRUIT, ...props });
	await select.click("trigger");
	select.log.length = 0;
	return select;
}

describe("Select.Root", () => {
	describe("whose items change while it is open", () => {
		it("drops a value whose item goes, also once the item is back", async () => {
			const { log, props, act, chosen, label } = await drawOpen({ value: "apple" });
			props.items = items("Banana", "Cherry");
			await act();
			expect(label()).toBe("Pick one");
			props.items = FRUIT;
			await act();
			expect(chosen()).toEqual([]);
			expect(changes(log)).toEqual(["null:none"]);
		});

		it.each([
			{ name: "the chosen item is", next: items("Apple", "Banana", "Date") },
			{ name: "every item is", next: items("Fig", "Grape", "Kiwi") },
		])("drops the value when $name replaced by another", async ({ next }) => {
			const { log, props, act, label } = await drawOpen({ value: "cherry" });
			props.items = next;
			await act();
			expect(label()).toBe("Pick one");
			expect(changes(log)).toEqual(["null:none"]);
		});

		it.each([
			{ change: "an item came above it", next: items("Fig", "Apple", "Banana", "Cherry") },
			{ change: "it went first", next: items("Banana", "Apple", "Cherry") },
			{ change: "it went last", next: items("Apple", "Cherry", "Banana") },
			{ change: "others came and went around it", next: items("Fig", "Banana", "Kiwi", "Apple") },
		])("stays on an item, and Enter picks it, once $change", async ({ next }) => {
			const { log, props, act, press, highlighted } = await drawOpen({ value: "apple" });
			await press("Down");
			expect(highlighted()).toEqual(["Banana"]);
			props.items = next;
			await act();
			expect(highlighted()).toEqual(["Banana"]);
			await press("Enter");
			expect(changes(log)).toEqual(['"banana":item-press']);
		});

		it("keeps the value when the items are only put in another order", async () => {
			const { log, props, act, chosen, listed } = await drawOpen({ value: "cherry" });
			props.items = items("Cherry", "Apple", "Banana");
			await act();
			expect(listed()?.map((line) => line.replace(/[›✓]/g, "").trim())).toEqual([
				"Cherry",
				"Apple",
				"Banana",
			]);
			expect(chosen()).toEqual(["Cherry"]);
			expect(log).toEqual([]);
		});

		it("has the arrows go through the items in the order they are shown in then", async () => {
			const { props, act, press, highlighted } = await drawOpen({});
			props.items = items("Cherry", "Apple", "Banana");
			await act();
			const seen = [];
			for (let i = 0; i < 3; i++) {
				await press("Down");
				seen.push(...highlighted());
			}
			expect(seen).toEqual(["Cherry", "Apple", "Banana"]);
		});

		it("keeps the value when items are added", async () => {
			const { log, props, act, chosen } = await drawOpen({ value: ["apple"], root: several });
			props.items = [...FRUIT, ...items("Date")];
			await act();
			expect(chosen()).toEqual(["Apple"]);
			expect(log).toEqual([]);
		});

		it("falls back to `defaultValue`, and to nothing once that item is gone too", async () => {
			const { log, props, act, click, label } = await drawOpen({
				root: { defaultValue: "banana" },
			});
			await click("item Cherry");
			await click("trigger");
			log.length = 0;
			props.items = items("Apple", "Banana");
			await act();
			expect(label()).toBe("banana");
			props.items = items("Apple");
			await act();
			expect(label()).toBe("Pick one");
			expect(changes(log)).toEqual(['"banana":none', "null:none"]);
		});

		it.each([
			{ name: "a value", props: { value: "banana" }, told: "null:none" },
			{ name: "a list", props: { value: ["apple", "cherry"], root: several }, told: "[]:none" },
		])("empties $name once when every item goes", async ({ props: given, told }) => {
			const { log, props, act, label } = await drawOpen(given);
			props.items = [];
			await expect.poll(async () => (await act(), changes(log))).toEqual([told]);
			expect(label()).toBe("Pick one");
			props.items = FRUIT;
			await act();
			expect(changes(log)).toEqual([told]);
		});

		it("drops from a list only the values whose items are gone or replaced", async () => {
			const { app, log, props, act, chosen } = await drawOpen({
				value: ["apple", "banana", "cherry"],
				root: several,
			});
			props.items = items("Apple", "Banana");
			await act();
			expect(app.heldValue()).toEqual(["apple", "banana"]);
			props.items = items("Apple", "Date");
			await act();
			expect(app.heldValue()).toEqual(["apple"]);
			expect(chosen()).toEqual(["Apple"]);
			expect(changes(log)).toEqual(['["apple","banana"]:none', '["apple"]:none']);
		});

		it("keeps the value of rows that come back as new objects, without isItemEqualToValue", async () => {
			const rows = () => ["Ada", "Grace"].map((name) => ({ value: { name }, label: name }));
			const first = rows();
			const { log, props, act, label } = await drawOpen({
				value: first[1]!.value,
				root: { itemToStringLabel: ({ name }: { name: string }) => name },
				inPlace: true,
				items: first,
			});
			props.items = rows();
			await act();
			expect(label()).toBe("Grace");
			expect(changes(log)).toEqual([]);
		});

		it("keeps the value while items move inside a group and new ones come", async () => {
			const { props, act, chosen, listed } = await drawSelect(SelectReorderedGroup, {});
			expect(chosen()).toEqual(["Beet"]);
			props.names = ["Artichoke", "Beet", "Carrot"];
			await act();
			props.names = ["Carrot", "Beet", "Artichoke"];
			await act();
			expect(listed()).toEqual(["Vegetables", "Carrot", "Beet ✓", "Artichoke", "Fruit", "Plum"]);
		});
	});

	describe("whose items change while it is closed", () => {
		it("opens with nothing chosen once the chosen item is gone", async () => {
			const select = await drawSelect(SelectApp, { value: "cherry", items: FRUIT });
			await focusClosed(select);
			select.props.items = items("Apple", "Banana");
			await select.act();
			await select.click("trigger");
			expect(select.chosen()).toEqual([]);
			expect(select.highlighted()).toEqual([]);
			expect(select.label()).toBe("Pick one");
		});

		it("opens with the rest of a list chosen", async () => {
			const { props, act, press, click, chosen } = await drawOpen({
				root: { ...several, defaultValue: ["apple", "cherry"] },
			});
			await press("Escape");
			props.items = items("Apple", "Banana");
			await act();
			await click("trigger");
			expect(chosen()).toEqual(["Apple"]);
		});
	});

	describe("whose items come late", () => {
		it("keeps a value that has no item yet, and marks it once its item is there", async () => {
			const { log, props, act, chosen, label } = await drawOpen({ value: "cherry", items: [] });
			expect(label()).toBe("cherry");
			props.items = FRUIT;
			await act();
			expect(chosen()).toEqual(["Cherry"]);
			expect(changes(log)).toEqual([]);
		});

		it("still marks it when it opens again", async () => {
			const { log, props, act, press, click, chosen, label } = await drawOpen({
				value: "cherry",
				items: [],
			});
			props.items = FRUIT;
			await act();
			await press("Escape");
			await click("trigger");
			expect(label()).toBe("cherry");
			expect(chosen()).toEqual(["Cherry"]);
			expect(changes(log)).toEqual([]);
		});

		it("keeps the value on every opening of a select that the app opens and loads anew", async () => {
			const { app, log, props, act, chosen, label } = await drawSelect(SelectApp, {
				open: false,
				value: "cherry",
				items: [],
				popup: { finalFocus: false },
			});
			for (let opening = 0; opening < 2; opening++) {
				props.items = [];
				await act(() => app.setOpen(true));
				props.items = FRUIT;
				await act();
				expect(chosen()).toEqual(["Cherry"]);
				await act(() => app.setOpen(false));
			}
			expect(label()).toBe("cherry");
			expect(log).toEqual([]);
		});
	});

	describe("given items and a value at once", () => {
		it.each([
			{ name: "one value", root: {}, value: "date", next: "banana" },
			{ name: "a list", root: several, value: ["date"], next: ["banana"] },
		])("keeps $name, the focus and the highlight", async ({ root, value, next }) => {
			const { log, props, act, focus, press, chosen, highlighted, focused } = await drawOpen({
				root,
				value,
				items: items("Apple", "Banana", "Cherry", "Date"),
			});
			await focus("item Apple");
			props.items = items("Apple", "Banana");
			props.value = next;
			await act();
			expect(chosen()).toEqual(["Banana"]);
			expect(highlighted()).toEqual(["Apple"]);
			expect(focused()).toBe("item Apple");
			expect(log).toEqual([]);
			await press("Down");
			expect(focused()).toBe("item Banana");
		});

		it("goes by a `multiple` given with them", async () => {
			const { log, props, act, chosen } = await drawOpen({ value: "apple" });
			props.root = several;
			props.value = ["apple"];
			props.items = items("Apple", "Banana");
			await act();
			expect(chosen()).toEqual(["Apple"]);
			expect(log).toEqual([]);
		});

		it("goes by an isItemEqualToValue given with them", async () => {
			const rows = ["Ada", "Grace", "Joan"].map((name) => ({ value: { name }, label: name }));
			const itemToStringLabel = ({ name }: { name: string }) => name;
			const { log, props, act, chosen } = await drawOpen({
				value: rows[0]!.value,
				root: { itemToStringLabel, isItemEqualToValue: Object.is },
				items: rows,
			});
			props.root = {
				itemToStringLabel,
				isItemEqualToValue: (a: { name: string }, b: { name: string }) => a.name === b.name,
			};
			props.value = { name: "Grace" };
			props.items = rows.slice(0, 2);
			await act();
			expect(chosen()).toEqual(["Grace"]);
			expect(log).toEqual([]);
		});
	});

	describe("whose value the app changes", () => {
		it("while it is open keeps its highlight until the item of the value comes", async () => {
			const { props, act, highlighted } = await drawOpen({
				value: "apple",
				items: items("Apple", "Banana"),
			});
			expect(highlighted()).toEqual(["Apple"]);
			props.value = "cherry";
			await act();
			expect(highlighted()).toEqual(["Apple"]);
			props.items = FRUIT;
			await act();
			expect(highlighted()).toEqual(["Cherry"]);
		});

		it("highlights an item that takes the value while it is open", async () => {
			const { props, act, highlighted } = await drawOpen({ value: "fig", inPlace: true });
			expect(highlighted()).toEqual([]);
			props.items = items("Apple", "Banana", "Fig");
			await act();
			expect(highlighted()).toEqual(["Fig"]);
		});

		it("while it is closed opens on the new one", async () => {
			const { props, act, press, click, highlighted } = await drawOpen({ value: "apple" });
			await press("Escape");
			props.value = "cherry";
			await act();
			await click("trigger");
			expect(highlighted()).toEqual(["Cherry"]);
		});

		it.each([
			{ name: "a string", of: (id: string): unknown => id },
			{ name: "an object", of: (id: string): unknown => ({ id }) },
		])("to $name in onOpenChange opens on it", async ({ of }) => {
			const idOf = (value: unknown) =>
				typeof value === "string" ? value : (value as { id: string }).id;
			const select = await drawSelect(SelectApp, {
				value: of("apple"),
				root: {
					itemToStringLabel: idOf,
					isItemEqualToValue: (a, b) => idOf(a) === idOf(b),
					onOpenChange: (open) => open && select.app.setValue(of("cherry")),
				},
				items: ["Apple", "Banana", "Cherry"].map((label) => ({
					value: of(label.toLowerCase()),
					label,
				})),
			});
			await focusClosed(select);
			await select.press("Down");
			expect(select.highlighted()).toEqual(["Cherry"]);
			expect(select.focused()).toBe("item Cherry");
			expect(select.label()).toBe("cherry");
		});
	});
});
