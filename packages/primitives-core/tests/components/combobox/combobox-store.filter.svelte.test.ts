// ComboboxStore's list from `items`: filtering by the query (a single selection's label shows
// every item), `limit`, groups, `createItems()` collections and their labels, `filteredItems`
// from the app, and the query a close freezes while the popup exits.
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";

import { createComboboxItems } from "../../../src/components/combobox/index.js";
import { REASONS } from "../../../src/foundation/kernel/index.js";
import { createAutocomplete, createCombobox } from "../../kit/kit-combobox.svelte.js";
import { changeDetails } from "../../kit/kit-details.js";
import { element } from "../../kit/kit-stand-ins.js";

const fruits = ["Apple", "Apricot", "Banana"];

type Combobox = ReturnType<typeof createCombobox>["store"];

/** The user types `text` into the input, which opens the popup as the Input part does. */
function typeText(store: Combobox, text: string) {
	store.steps.setInputValue(text, changeDetails(REASONS.inputChange, "input"), {
		typed: true,
		edit: true,
	});
	store.steps.requestOpen(true, changeDetails(REASONS.inputChange, "input"));
	flushSync();
}

describe("ComboboxStore", () => {
	describe("filtering items", () => {
		it("filters the items by the typed query with the locale's collator", () => {
			const { store } = createCombobox({ items: fruits });
			typeText(store, "ap");
			expect(store.items.filteredValues).toEqual(["Apple", "Apricot"]);
			typeText(store, "APR");
			expect(store.items.filteredValues).toEqual(["Apricot"]);
			expect(store.listEmpty).toBe(false);
			typeText(store, "z");
			expect(store.listEmpty).toBe(true);
		});

		it("shows every item while an outside input only shows the selected label", () => {
			const { store } = createCombobox({ items: fruits, defaultValue: "Banana" });
			store.elements.setInput(element("input"), false);
			flushSync();
			expect(store.inputValue).toBe("Banana");
			expect(store.bypassFiltering).toBe(true);
			expect(store.items.filteredValues).toEqual(fruits);
			typeText(store, "Banan");
			expect(store.bypassFiltering).toBe(false);
			expect(store.items.filteredValues).toEqual(["Banana"]);
		});

		it("takes at most `limit` items, across groups, and drops groups left empty", () => {
			const groups = [
				{ value: "A", items: ["Apple", "Apricot"] },
				{ value: "B", items: ["Banana", "Blueberry"] },
			];
			const { store, props } = createCombobox({ items: groups, limit: 3 });
			expect(store.items.grouped).toBe(true);
			expect(store.items.filteredValues).toEqual(["Apple", "Apricot", "Banana"]);
			props.limit = undefined;
			typeText(store, "b");
			expect(store.items.filteredItems).toEqual([{ value: "B", items: ["Banana", "Blueberry"] }]);
		});

		it("filters with the Root's filter, given each item and its label", () => {
			const { store } = createCombobox({
				items: [{ name: "Apple" }, { name: "Banana" }],
				itemToStringLabel: (item: { name: string }) => item.name,
				filter: (item: unknown, query: string, toString?: (item: unknown) => string) =>
					(toString?.(item) ?? "").endsWith(query),
			});
			typeText(store, "na");
			expect(store.items.filteredValues).toEqual([{ name: "Banana" }]);
		});

		it("leaves an autocomplete's items unfiltered in inline and none modes", () => {
			const { store, props } = createAutocomplete({ items: fruits, mode: "inline" });
			typeText(store, "ban");
			expect(store.items.filteredValues).toEqual(fruits);
			props.mode = "list";
			flushSync();
			expect(store.items.filteredValues).toEqual(["Banana"]);
		});

		it("labels values with a `createItems()` collection, also values outside its data", () => {
			const users = [
				{ id: 1, name: "Alice" },
				{ id: 2, name: "Bob" },
			];
			const items = createComboboxItems(users, {
				getValue: (user) => user.id,
				getLabel: (user) => user.name,
			});
			const { store } = createCombobox({ items, defaultValue: 2 });
			expect(store.items.collection).not.toBe(null);
			expect(store.values).toEqual([1, 2]);
			expect(store.selectedLabel).toBe("Bob");
			expect(store.items.label(7)).toBe("7");
			typeText(store, "ali");
			expect(store.items.filteredValues).toEqual([1]);
		});

		it("throws for an `items` object that isn't a `createItems()` collection", () => {
			expect(() => createCombobox({ items: { data: ["a"] } })).toThrow(
				"Sohedra: The `items` prop received an object that is not a collection",
			);
		});

		it("labels values from `{ value, label }` items outside a collection", () => {
			const { store } = createCombobox({
				items: [
					{ value: "us", label: "United States" },
					{ value: "fr", label: "France" },
				],
			});
			expect(store.items.labeledItems).toHaveLength(2);
		});

		it("renders the app's own `filteredItems`, mapped to values through a collection", () => {
			const users = [
				{ id: 1, name: "Alice" },
				{ id: 2, name: "Bob" },
			];
			const items = createComboboxItems(users, {
				getValue: (user) => user.id,
				getLabel: (user) => user.name,
			});
			const { store, props } = createCombobox({ items, filteredItems: [users[1]] });
			expect(store.derivesList).toBe(true);
			expect(store.items.filteredValues).toEqual([2]);
			props.filteredItems = [];
			flushSync();
			expect(store.listEmpty).toBe(true);
		});

		it("labels a selection from the app's `filteredItems` that the collection's data lacks", () => {
			const items = createComboboxItems([{ id: 1, name: "Alice" }], {
				getValue: (user) => user.id,
				getLabel: (user) => user.name,
			});
			const { store } = createCombobox({
				items,
				filteredItems: [{ id: 9, name: "Zed" }],
				defaultValue: 9,
			});
			expect(store.selectedLabel).toBe("Zed");
		});

		it("ignores `filteredItems` while the input only shows a selection the items hold", () => {
			const { store } = createCombobox({
				items: fruits,
				filteredItems: [],
				defaultValue: "Apple",
			});
			store.elements.setInput(element("input"), false);
			flushSync();
			expect(store.items.filteredValues).toEqual(fruits);
		});
	});

	describe("the query a close freezes", () => {
		it("keeps filtering by the typed query while a single combobox's popup exits", () => {
			const { store } = createCombobox({ items: fruits });
			typeText(store, "ban");
			store.steps.requestOpen(false, changeDetails(REASONS.escapeKey, "keydown"));
			flushSync();
			expect(store.closeQuery).toBe("ban");
			expect(store.items.filteredValues).toEqual(["Banana"]);

			store.popup.unmount();
			flushSync();
			expect(store.closeQuery).toBe(null);
			expect(store.inputQuery.changedAfterOpen).toBe(false);
		});

		it("clears an outside input's multiple-mode query at once, keeping the list frozen", () => {
			const { store } = createCombobox({ items: fruits, multiple: true });
			store.elements.setInput(element("input"), false);
			typeText(store, "ap");
			store.steps.requestOpen(false, changeDetails(REASONS.escapeKey, "keydown"));
			flushSync();
			expect(store.inputValue).toBe("");
			expect(store.items.filteredValues).toEqual(["Apple", "Apricot"]);
		});

		it("doesn't freeze a query the user didn't change, or an empty one", () => {
			const { store } = createCombobox({ items: fruits });
			store.steps.requestOpen(true, changeDetails(REASONS.triggerPress));
			flushSync();
			store.steps.requestOpen(false, changeDetails(REASONS.escapeKey, "keydown"));
			flushSync();
			expect(store.closeQuery).toBe(null);
		});

		it("releases the frozen query when typing reopens the popup", () => {
			const { store } = createCombobox({ items: fruits });
			typeText(store, "ap");
			store.steps.requestOpen(false, changeDetails(REASONS.escapeKey, "keydown"));
			flushSync();
			typeText(store, "apr");
			expect(store.closeQuery).toBe(null);
			expect(store.items.filteredValues).toEqual(["Apricot"]);
		});
	});
});
