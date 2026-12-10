// Combobox's rules on plain values: the variant's selection mode and highlight options, the chip to
// focus after a removal, createItems' collections, the popup id and focus, list navigation, the
// item filters (a selected label shows every item), `items` filtering and the external window.

import { describe, expect, it, vi } from "vitest";

import {
	comboboxItemIndex,
	comboboxListQuery,
	comboboxSelectionKept,
	createExternalWindow,
	isItemCollection,
	itemList,
} from "../../../src/components/combobox/combobox-rules.js";
import {
	autocompleteShowsHighlight,
	autocompleteStaticItems,
	comboboxAutoHighlight,
	comboboxBackdropState,
	comboboxFinalFocus,
	comboboxInitialFocus,
	comboboxInstantType,
	comboboxItemIndicatorState,
	comboboxListNavigation,
	comboboxSelectionMode,
	createCollatorItemFilter,
	createComboboxFilter,
	createComboboxItems,
	createSingleSelectionCollatorFilter,
	filterComboboxItems,
	flattenItems,
	getComboboxPopupId,
	getIndexAfterChipRemoval,
} from "../../../src/components/combobox/index.js";
import { createTextFilter } from "../../../src/foundation/filter/index.js";
import { defaultItemEquality } from "../../../src/foundation/list/index.js";

interface User {
	id: number;
	name: string;
}

const users: User[] = [
	{ id: 1, name: "Alice" },
	{ id: 2, name: "Bob" },
	{ id: 3, name: "Carol" },
];

const getUserId = (user: User) => user.id;
const getUserName = (user: User) => user.name;

describe("Combobox part utilities", () => {
	it("returns no index after removing the only chip", () => {
		expect(getIndexAfterChipRemoval(0, 1)).toBe(undefined);
	});

	it("focuses the chip that takes the removed one's place, or the one before the last", () => {
		expect(getIndexAfterChipRemoval(0, 3)).toBe(0);
		expect(getIndexAfterChipRemoval(1, 3)).toBe(1);
		expect(getIndexAfterChipRemoval(2, 3)).toBe(1);
	});

	it("gives the item indicator and the backdrop their states", () => {
		expect(comboboxItemIndicatorState(true, "ending")).toEqual({
			selected: true,
			transitionStatus: "ending",
		});
		expect(comboboxBackdropState(false, undefined)).toEqual({
			open: false,
			transitionStatus: undefined,
		});
	});
});

describe("Combobox variant rules", () => {
	it("selects one value or several in a combobox, none in an autocomplete", () => {
		expect(comboboxSelectionMode("combobox", false)).toBe("single");
		expect(comboboxSelectionMode("combobox", true)).toBe("multiple");
		expect(comboboxSelectionMode("autocomplete", true)).toBe("none");
	});

	it("highlights after typing with autoHighlight, and at once with always", () => {
		expect(comboboxAutoHighlight(undefined)).toBe(false);
		expect(comboboxAutoHighlight(false)).toBe(false);
		expect(comboboxAutoHighlight(true)).toBe("input-change");
		expect(comboboxAutoHighlight("always")).toBe("always");
	});

	it("shows the highlight in an autocomplete's input in inline and both modes, unless read-only", () => {
		expect(autocompleteShowsHighlight("inline", false)).toBe(true);
		expect(autocompleteShowsHighlight("both", false)).toBe(true);
		expect(autocompleteShowsHighlight("both", true)).toBe(false);
		expect(autocompleteShowsHighlight("list", false)).toBe(false);
	});

	it("leaves an autocomplete's items unfiltered in inline and none modes", () => {
		expect(autocompleteStaticItems("inline")).toBe(true);
		expect(autocompleteStaticItems("none")).toBe(true);
		expect(autocompleteStaticItems("list")).toBe(false);
		expect(autocompleteStaticItems("both")).toBe(false);
	});

	it("skips transitions for a click or a dismissal only", () => {
		expect(comboboxInstantType("click")).toBe("click");
		expect(comboboxInstantType("dismiss")).toBe("dismiss");
		expect(comboboxInstantType("focus")).toBe(undefined);
		expect(comboboxInstantType(undefined)).toBe(undefined);
	});
});

describe("Combobox highlight rules", () => {
	it("follows a highlight under the shown selected label, else the query, only while listed", () => {
		const facts = { listed: true, showsLabel: false, selectedLabel: "Apple", query: "ap" };
		expect(comboboxListQuery(facts)).toBe("ap");
		expect(comboboxListQuery({ ...facts, showsLabel: true })).toBe("Apple");
		expect(comboboxListQuery({ ...facts, listed: false })).toBe(null);
	});

	it("registers an item at its index prop, else at its place among a virtualized list's values", () => {
		const facts = {
			index: undefined,
			virtualized: false,
			value: "b",
			filteredValues: ["a", "b"],
			isItemEqualToValue: defaultItemEquality,
		};
		expect(comboboxItemIndex(facts)).toBe(undefined);
		expect(comboboxItemIndex({ ...facts, index: 4 })).toBe(4);
		expect(comboboxItemIndex({ ...facts, virtualized: true })).toBe(1);
		expect(comboboxItemIndex({ ...facts, virtualized: true, value: "z" })).toBe(-1);
	});

	it("keeps the user's highlight while the selection it was made with stays", () => {
		const byId = (item: unknown, value: unknown) =>
			typeof item === "object" &&
			item !== null &&
			typeof value === "object" &&
			value !== null &&
			"id" in item &&
			"id" in value &&
			item.id === value.id;
		expect(comboboxSelectionKept("a", "a", false, defaultItemEquality)).toBe(true);
		expect(comboboxSelectionKept({ id: 1 }, { id: 1 }, false, byId)).toBe(true);
		expect(comboboxSelectionKept("a", "b", false, defaultItemEquality)).toBe(false);
		expect(comboboxSelectionKept(["a", "b"], ["a", "b"], true, defaultItemEquality)).toBe(true);
		expect(comboboxSelectionKept(["a"], ["a", "b"], true, defaultItemEquality)).toBe(false);
	});
});

describe("comboboxListNavigation", () => {
	const facts = {
		disabled: false,
		mode: "single" as const,
		autoHighlight: false as const,
		loopFocus: true,
		highlightItemOnHover: true,
		keepHighlight: false,
		grid: false,
		gridRowOf: () => null,
		highlighted: false,
		inputInsidePopup: false,
		rtl: false,
		selectedIndex: 2,
		queryChanged: false,
	};

	it("moves the highlight virtually from the input, opening on the selected item", () => {
		expect(comboboxListNavigation(facts)).toMatchObject({
			enabled: true,
			virtual: true,
			loop: true,
			allowEscape: true,
			focusItemOnOpen: "auto",
			focusItemOnHover: true,
			resetOnPointerLeave: true,
			orientation: "vertical",
			homeEnd: false,
			gridRowOf: undefined,
			selectedIndex: 2,
		});
	});

	it("highlights nothing on opening once the user typed, or in an autocomplete without autoHighlight", () => {
		expect(comboboxListNavigation({ ...facts, queryChanged: true }).focusItemOnOpen).toBe(false);
		expect(comboboxListNavigation({ ...facts, mode: "none" }).focusItemOnOpen).toBe(false);
		expect(
			comboboxListNavigation({ ...facts, mode: "none", autoHighlight: "input-change" })
				.focusItemOnOpen,
		).toBe("auto");
	});

	it("doesn't escape past the ends with autoHighlight, which would highlight straight back", () => {
		expect(comboboxListNavigation({ ...facts, autoHighlight: "always" }).allowEscape).toBe(false);
		expect(comboboxListNavigation({ ...facts, loopFocus: false }).allowEscape).toBe(false);
	});

	it("moves along a grid's row once an item is highlighted, and keeps Home and End inside the popup", () => {
		const grid = comboboxListNavigation({ ...facts, grid: true, highlighted: true });
		expect(grid.orientation).toBe("horizontal");
		expect(grid.gridRowOf).toBe(facts.gridRowOf);
		expect(comboboxListNavigation({ ...facts, grid: true }).orientation).toBe("vertical");
		expect(comboboxListNavigation({ ...facts, inputInsidePopup: true }).homeEnd).toBe(true);
		expect(comboboxListNavigation({ ...facts, disabled: true }).enabled).toBe(false);
		expect(comboboxListNavigation({ ...facts, keepHighlight: true }).resetOnPointerLeave).toBe(
			false,
		);
	});
});

describe("Combobox popup focus", () => {
	it("leaves focus on an outside input, and takes the default inside the popup", () => {
		expect(comboboxInitialFocus(undefined, false)).toBe(false);
		expect(comboboxInitialFocus(undefined, true)).toBe(undefined);
		expect(comboboxInitialFocus("target", false)).toBe("target");
	});

	it("returns focus to the trigger only while the input is inside the popup", () => {
		expect(comboboxFinalFocus(undefined, true)).toBe(true);
		expect(comboboxFinalFocus(null, false)).toBe(false);
		expect(comboboxFinalFocus("target", false)).toBe("target");
	});
});

describe("Combobox items", () => {
	const groups = [
		{ value: "Fruits", items: ["apple", "apricot", "banana"] },
		{ value: "Vegetables", items: ["artichoke", "beet"] },
	];
	const startsWith = (item: unknown, query: string) => String(item).startsWith(query);

	it("reads only an array as items", () => {
		expect(itemList(["a"])).toEqual(["a"]);
		expect(itemList(undefined)).toBe(undefined);
		expect(itemList("a")).toBe(undefined);
		expect(
			isItemCollection(createComboboxItems(users, { getValue: getUserId, getLabel: getUserName })),
		).toBe(true);
		expect(isItemCollection(["a"])).toBe(false);
		expect(isItemCollection(undefined)).toBe(false);
	});

	it("flattens grouped items, and passes flat ones through", () => {
		expect(flattenItems(groups)).toEqual(["apple", "apricot", "banana", "artichoke", "beet"]);
		expect(flattenItems(["a", "b"])).toEqual(["a", "b"]);
		expect(flattenItems(undefined)).toEqual([]);
	});

	it("filters flat items by the query, up to the limit", () => {
		const items = ["apple", "apricot", "banana"];
		expect(filterComboboxItems(items, "", startsWith, -1)).toBe(items);
		expect(filterComboboxItems(items, "ap", startsWith, -1)).toEqual(["apple", "apricot"]);
		expect(filterComboboxItems(items, "ap", startsWith, 1)).toEqual(["apple"]);
		expect(filterComboboxItems(items, "", startsWith, 2)).toEqual(["apple", "apricot"]);
	});

	it("keeps a group's fields, drops a group left empty, and counts the limit across groups", () => {
		expect(filterComboboxItems(groups, "a", startsWith, -1)).toEqual([
			{ value: "Fruits", items: ["apple", "apricot"] },
			{ value: "Vegetables", items: ["artichoke"] },
		]);
		expect(filterComboboxItems(groups, "b", startsWith, -1)).toEqual([
			{ value: "Fruits", items: ["banana"] },
			{ value: "Vegetables", items: ["beet"] },
		]);
		expect(filterComboboxItems(groups, "a", startsWith, 2)).toEqual([
			{ value: "Fruits", items: ["apple", "apricot"] },
		]);
		expect(filterComboboxItems(groups, "z", startsWith, -1)).toEqual([]);
	});

	it("projects an external window's items to values and finds an item back by its value", () => {
		const window = createExternalWindow([{ value: "Team", items: users }], (item) =>
			typeof item === "object" && item !== null && "id" in item ? item.id : undefined,
		);
		expect(window.values).toEqual([1, 2, 3]);
		expect(window.findItem(2, defaultItemEquality)).toBe(users[1]);
		expect(window.findItem(4, defaultItemEquality)).toBe(undefined);
		const loose = (item: unknown, value: unknown) => String(item) === String(value);
		expect(window.findItem("3", loose)).toBe(users[2]);
	});
});

describe("Combobox.createItems", () => {
	describe("lazy normalization", () => {
		it("does not call the accessors when creating a flat collection", () => {
			const getValue = vi.fn(getUserId);
			const getLabel = vi.fn(getUserName);

			createComboboxItems(users, { getValue, getLabel });

			expect(getValue).not.toHaveBeenCalled();
			expect(getLabel).not.toHaveBeenCalled();
		});

		it("does not call the accessors when creating a grouped collection", () => {
			const getValue = vi.fn(getUserId);
			const getLabel = vi.fn(getUserName);

			const groups = [{ value: "Team", items: users }];
			createComboboxItems(groups, { getValue, getLabel });

			expect(getValue).not.toHaveBeenCalled();
			expect(getLabel).not.toHaveBeenCalled();
		});
	});

	describe("labels", () => {
		// The collection's lookups, which the public type keeps opaque.
		function lookups(created: unknown) {
			if (!isItemCollection(created)) {
				throw new Error("Expected a createItems() collection.");
			}
			return created;
		}

		it("labels values from their items, falling back to the value for one not in the data", () => {
			const collection = lookups(
				createComboboxItems(users, { getValue: getUserId, getLabel: getUserName }),
			);
			expect(collection.value(users[0])).toBe(1);
			expect(collection.label(2, defaultItemEquality, undefined)).toBe("Bob");
			expect(collection.label(9, defaultItemEquality, undefined)).toBe("9");
			expect(
				collection.label(9, defaultItemEquality, (value: unknown) => `#${String(value)}`),
			).toBe("#9");
			expect(collection.hasValue(3, defaultItemEquality)).toBe(true);
			expect(collection.hasValue(9, defaultItemEquality)).toBe(false);
			const loose = (item: unknown, value: unknown) => String(item) === String(value);
			expect(collection.label("1", loose, undefined)).toBe("Alice");
		});

		it("reports two items that derive the same value, and keeps the first one's label", () => {
			const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
			const collection = lookups(
				createComboboxItems([...users, { id: 1, name: "Alicia" }], {
					getValue: getUserId,
					getLabel: getUserName,
				}),
			);
			expect(collection.label(1, defaultItemEquality, undefined)).toBe("Alice");
			expect(consoleError).toHaveBeenCalledWith(
				expect.stringContaining("Two items passed to createItems() derived the value 1"),
			);
			consoleError.mockRestore();
		});
	});
});

describe("Combobox root utilities", () => {
	// The locale filter: a collator for search, ignoring case, accents and punctuation.
	const filter = createTextFilter(
		new Intl.Collator("en", { usage: "search", sensitivity: "base", ignorePunctuation: true }),
	);

	describe("getComboboxPopupId", () => {
		it("derives an id only when the root has an id", () => {
			expect(getComboboxPopupId("fruit")).toBe("fruit-popup");
			expect(getComboboxPopupId(null)).toBe(undefined);
			expect(getComboboxPopupId(undefined)).toBe(undefined);
		});
	});

	describe("createCollatorItemFilter", () => {
		it("rejects nullish items and filters primitives and projected objects", () => {
			const primitiveFilter = createCollatorItemFilter(filter);
			const objectFilter = createCollatorItemFilter(filter, (item: unknown) =>
				String((item as { name: string }).name),
			);

			expect(primitiveFilter(null, "app")).toBe(false);
			expect(primitiveFilter(undefined, "app")).toBe(false);
			expect(primitiveFilter("Apple", "app")).toBe(true);
			expect(objectFilter({ name: "Banana" }, "nan")).toBe(true);
		});
	});

	describe("createSingleSelectionCollatorFilter", () => {
		it("shows all items for an empty query and rejects nullish items", () => {
			const itemFilter = createSingleSelectionCollatorFilter(filter);

			expect(itemFilter(null, "app")).toBe(false);
			expect(itemFilter(undefined, "app")).toBe(false);
			expect(itemFilter("Apple", "")).toBe(true);
		});

		it("shows all items when the query exactly matches the selected label", () => {
			const itemFilter = createSingleSelectionCollatorFilter(filter, undefined, "Apple");

			expect(itemFilter("Banana", "apple")).toBe(true);
		});

		it("shows all items when the query matches a selected label with surrounding spaces", () => {
			const itemFilter = createSingleSelectionCollatorFilter(filter, undefined, " Apple ");

			expect(itemFilter("Banana", "apple")).toBe(true);
			expect(itemFilter("Banana", " Apple ")).toBe(true);
		});

		it("uses the selection-aware filter for a single combobox, the plain one for multiple", () => {
			const single = createComboboxFilter(filter, { value: "Apple" });
			expect(single.contains("Banana", "apple")).toBe(true);
			expect(single.contains("Banana", "ban")).toBe(true);
			expect(single.contains("Cherry", "ban")).toBe(false);
			const multiple = createComboboxFilter(filter, { multiple: true, value: ["Apple"] });
			expect(multiple.contains("Banana", "apple")).toBe(false);
			expect(multiple.contains(null, "")).toBe(false);
		});

		it("otherwise filters the current item", () => {
			const itemFilter = createSingleSelectionCollatorFilter(filter, undefined, "Apple");

			expect(itemFilter("Banana", "app")).toBe(false);
			expect(itemFilter("Banana", "nan")).toBe(true);
		});
	});
});
