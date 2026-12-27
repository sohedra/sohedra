import { describe, expect, it, vi } from "vitest";

import { drawSelect } from "../../kit/kit-select.svelte.js";
import SelectApp from "./fixtures/select-app.svelte";
import SelectInlineValues from "./fixtures/select-inline-values.svelte";

interface Person {
	id: number;
	name: string;
}
const PEOPLE: Person[] = [
	{ id: 1, name: "Ada" },
	{ id: 2, name: "Grace" },
];
const people = PEOPLE.map((value) => ({ value, label: value.name }));
const byId = {
	isItemEqualToValue: (item: Person, value: Person) => item.id === value.id,
	itemToStringLabel: (item: Person) => item.name,
};

describe("Select.Root", () => {
	it("takes the item clicked, shows it, closes and gives focus back to the trigger", async () => {
		const { log, click, listed, label, focused } = await drawSelect(SelectApp, {
			root: { items: { banana: "Banana" } },
		});
		await click("trigger");
		await click("item Banana");
		expect(listed()).toBeNull();
		expect(label()).toBe("Banana");
		expect(focused()).toBe("trigger");
		expect(log).toEqual(["true:trigger-press", '"banana":item-press', "false:item-press"]);
	});

	it("marks the item of its `defaultValue`, and no other", async () => {
		const { click, chosen, label } = await drawSelect(SelectApp, {
			root: { defaultValue: "banana" },
		});
		expect(label()).toBe("banana");
		await click("trigger");
		expect(chosen()).toEqual(["Banana"]);
	});

	it("marks the item of the app's value in a popup open from the start", async () => {
		const { chosen } = await drawSelect(SelectApp, {
			value: "cherry",
			root: { defaultOpen: true },
		});
		expect(chosen()).toEqual(["Cherry"]);
	});

	it("moves the mark as the app sets another value while it is open", async () => {
		const { props, act, click, chosen, label } = await drawSelect(SelectApp, { value: "apple" });
		await click("trigger");
		props.value = "cherry";
		await act();
		expect(chosen()).toEqual(["Cherry"]);
		expect(label()).toBe("cherry");
	});

	it("shows a value the app sets before it ever opened, and after", async () => {
		const { props, act, click, press, label } = await drawSelect(SelectApp, { value: "apple" });
		props.value = "cherry";
		await act();
		expect(label()).toBe("cherry");
		await click("trigger");
		await press("Escape");
		props.value = "banana";
		await act();
		expect(label()).toBe("banana");
	});

	it("keeps the app's value when the app drops the user's choice", async () => {
		const { log, click, chosen, label } = await drawSelect(SelectApp, {
			value: "apple",
			keepsValue: true,
		});
		await click("trigger");
		await click("item Banana");
		expect(label()).toBe("apple");
		await click("trigger");
		expect(chosen()).toEqual(["Apple"]);
		expect(log).toContain('"banana":item-press');
	});

	it("keeps the value on a choice the app cancels, and still closes", async () => {
		const { log, click, listed, label } = await drawSelect(SelectApp, {
			root: { defaultValue: "apple", onValueChange: (_, details) => details.cancel() },
		});
		await click("trigger");
		await click("item Banana");
		expect(listed()).toBeNull();
		expect(label()).toBe("apple");
		expect(log).toEqual(["true:trigger-press", '"banana":item-press', "false:item-press"]);
	});

	it("keeps the value and closes when the chosen item is chosen again", async () => {
		const { app, click, listed } = await drawSelect(SelectApp, { value: "banana" });
		await click("trigger");
		await click("item Banana");
		expect(listed()).toBeNull();
		expect(app.heldValue()).toBe("banana");
	});

	it.each([
		{ name: "no item has", value: "durian" },
		{ name: "is null", value: null },
	])("marks no item for a value that $name", async ({ value }) => {
		const { props, act, click, chosen } = await drawSelect(SelectApp, { value: "banana" });
		await click("trigger");
		expect(chosen()).toEqual(["Banana"]);
		props.value = value;
		await act();
		expect(chosen()).toEqual([]);
	});

	it("chooses an item whose value is null, whose label then shows", async () => {
		const items = [{ value: null, label: "Any fruit" }, ...["Apple"].map(asItem)];
		const { log, click, chosen, label } = await drawSelect(SelectApp, {
			root: { items, defaultValue: "apple" },
			items,
		});
		expect(label()).toBe("Apple");
		await click("trigger");
		await click("item Any fruit");
		expect(label()).toBe("Any fruit");
		expect(log).toContain("null:item-press");
		await click("trigger");
		expect(chosen()).toEqual(["Any fruit"]);
	});

	describe("with object values", () => {
		it.each([
			{ name: "once it opens", defaultOpen: false },
			{ name: "open from the start", defaultOpen: true },
		])("matches one to its item by isItemEqualToValue, $name", async ({ defaultOpen }) => {
			const { click, chosen, label } = await drawSelect(SelectApp, {
				root: { ...byId, defaultValue: { id: 2, name: "Grace" }, defaultOpen },
				items: people,
			});
			expect(label()).toBe("Grace");
			if (!defaultOpen) {
				await click("trigger");
			}
			expect(chosen()).toEqual(["Grace"]);
		});

		it("gives isItemEqualToValue the item first and the chosen value second", async () => {
			type Sourced = { id: number; from: "item" | "app" };
			const { click, chosen } = await drawSelect(SelectApp, {
				root: {
					multiple: true,
					defaultOpen: true,
					defaultValue: [{ id: 2, from: "app" }],
					itemToStringLabel: ({ id }: Sourced) => `#${id}`,
					isItemEqualToValue: (item: Sourced, value: Sourced) =>
						item.id === value.id && item.from === "item" && value.from === "app",
				},
				items: PEOPLE.map(({ id, name }) => ({ value: { id, from: "item" }, label: name })),
			});
			expect(chosen()).toEqual(["Grace"]);
			await click("item Grace");
			expect(chosen()).toEqual([]);
		});

		it("never gives isItemEqualToValue the whole list of a multiple select", async () => {
			const isItemEqualToValue = vi.fn(byId.isItemEqualToValue);
			const { click } = await drawSelect(SelectApp, {
				root: { ...byId, isItemEqualToValue, multiple: true, defaultValue: [PEOPLE[0]] },
				items: people,
			});
			await click("trigger");
			await click("item Grace");
			expect(isItemEqualToValue).toHaveBeenCalled();
			expect(isItemEqualToValue.mock.calls.flat().filter((each) => Array.isArray(each))).toEqual(
				[],
			);
		});

		it("opens on the chosen item when each item's value is a new object every time", async () => {
			const { click, highlighted, chosen } = await drawSelect(SelectInlineValues, {
				value: { id: "b" },
			});
			await click("trigger");
			expect(highlighted()).toEqual(["b"]);
			expect(chosen()).toEqual(["b"]);
		});
	});
});

function asItem(label: string) {
	return { value: label.toLowerCase(), label };
}
