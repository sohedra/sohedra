// The list's selection rules as values in and an answer out: how item values compare with the
// selected value, which item is selected, and how values and items read as labels and form values.
import { describe, expect, it, vi } from "vitest";

import type { SelectItems } from "../../../src/components/select/index.js";
import {
	compareItemEquality,
	defaultItemEquality,
	findItemIndex,
	findSelectionIndex,
	hasNullItemLabel,
	isGroupedItems,
	isHiddenInputNeeded,
	isSelectedValueDirty,
	matchItemText,
	openSelectionAnchor,
	removeItem,
	resolveMultipleLabels,
	resolveSelectedLabel,
	resolveValueDisplay,
	selectedValueIncludes,
	stringifyAsLabel,
	stringifyAsValue,
} from "../../../src/foundation/list/list-selection-rules.js";

const byId = (a: { id: number }, b: { id: number }) => a.id === b.id;

describe("compareItemEquality", () => {
	it("matches null and undefined only by identity, whatever the comparer", () => {
		const always = vi.fn(() => true);
		expect(compareItemEquality(null, { id: 1 }, always)).toBe(false);
		expect(compareItemEquality(undefined, undefined, always)).toBe(true);
		expect(always).not.toHaveBeenCalled();
	});
});

describe("findSelectionIndex", () => {
	it("finds the first selected item in rendered order in multiple mode", () => {
		expect(findSelectionIndex(["a", "b", "c"], ["c", "b"], defaultItemEquality, true)).toBe(1);
		expect(findSelectionIndex(["a", "b"], ["x"], defaultItemEquality, true)).toBe(null);
		// Outside multiple mode an array is a single value.
		const pair = ["a", "b"];
		expect(findSelectionIndex([pair, "a"], pair, defaultItemEquality, false)).toBe(0);
	});

	it("tells +0 and -0 apart with the default comparer, as Object.is does", () => {
		expect(findSelectionIndex([0, -0], [-0], defaultItemEquality, true)).toBe(1);
	});

	it("skips the gaps of a sparse list of values", () => {
		const values: unknown[] = [];
		values[2] = "c";
		expect(findSelectionIndex(values, undefined, defaultItemEquality, false)).toBe(null);
		expect(findSelectionIndex(values, ["c"], defaultItemEquality, true)).toBe(2);
	});

	it("reads the selected values once instead of rescanning them for every item", () => {
		// Nothing rendered is selected, so a nested scan would visit every pair.
		const itemValues = Array.from({ length: 200 }, (_, i) => `item-${i}`);

		let reads = 0;
		const selectedValues = new Proxy(
			Array.from({ length: 100 }, (_, i) => `filtered-out-${i}`),
			{
				get(target, key, receiver) {
					if (typeof key === "string" && String(Number(key)) === key) {
						reads += 1;
					}
					return Reflect.get(target, key, receiver);
				},
			},
		);

		expect(findSelectionIndex(itemValues, selectedValues, defaultItemEquality, true)).toBe(null);
		expect(reads).toBeLessThanOrEqual(itemValues.length + selectedValues.length);
	});

	it("matches NaN and null against themselves", () => {
		expect(findSelectionIndex([1, NaN], [NaN], defaultItemEquality, true)).toBe(1);
		expect(findSelectionIndex(["a", null], [null], defaultItemEquality, true)).toBe(1);
	});

	it("looks the values up with a custom comparer in multiple mode", () => {
		expect(findSelectionIndex([{ id: 1 }, { id: 2 }], [{ id: 2 }], byId, true)).toBe(1);
	});
});

describe("findItemIndex", () => {
	it("finds no item in a missing list of values", () => {
		expect(findItemIndex(undefined, "a", defaultItemEquality)).toBe(-1);
		expect(findItemIndex(["a", "b"], "b", defaultItemEquality)).toBe(1);
	});
});

describe("with a custom comparer", () => {
	it("uses it for lookups, removal and dirtiness", () => {
		const selected = [{ id: 1 }, { id: 2 }];
		expect(selectedValueIncludes(selected, { id: 2 }, byId)).toBe(true);
		expect(removeItem(selected, { id: 1 }, byId)).toEqual([{ id: 2 }]);
		expect(isSelectedValueDirty([{ id: 1 }, { id: 2 }], selected, byId as never)).toBe(false);
		// The same values in another order are a change.
		expect(isSelectedValueDirty([{ id: 2 }, { id: 1 }], selected, byId as never)).toBe(true);
		// Single values compare by identity.
		expect(isSelectedValueDirty({ id: 1 }, selected[0], byId as never)).toBe(true);
	});

	it("finds no selected value in a missing list, and a list of another length is dirty", () => {
		expect(selectedValueIncludes(null, { id: 1 }, byId)).toBe(false);
		expect(isSelectedValueDirty(["a"], ["a", "b"], defaultItemEquality)).toBe(true);
	});
});

describe("stringifyAsLabel and stringifyAsValue", () => {
	it("stringify labelled items by label for display and by value for forms", () => {
		const item = { value: 1, label: "One" };
		expect(stringifyAsLabel(item)).toBe("One");
		expect(stringifyAsValue(item)).toBe("1");
		expect(stringifyAsValue({ id: 3 }, (value) => String((value as { id: number }).id))).toBe("3");
	});

	it("stringify an item whose label is a snippet by its value", () => {
		const snippet = () => {};
		expect(stringifyAsLabel({ value: "test", label: snippet })).toBe("test");
	});

	it("use the item's own text for a value JSON can't hold", () => {
		const cycle: { self?: unknown } = {};
		cycle.self = cycle;
		expect(stringifyAsValue(cycle)).toBe("[object Object]");
		expect(stringifyAsValue(BigInt(1))).toBe("1");
	});

	it("read none as an empty string, and give itemToStringLabel the item", () => {
		expect(stringifyAsValue(null)).toBe("");
		expect(stringifyAsLabel("a", (item) => `<${String(item)}>`)).toBe("<a>");
		expect(stringifyAsLabel({ value: 2 })).toBe("2");
	});
});

describe("isGroupedItems", () => {
	it.each<[string, readonly unknown[], boolean]>([
		["an undefined items field", [{ value: "a", items: undefined }], false],
		["a non-array items field", [{ value: "a", items: 3 }], false],
		["an array items field", [{ value: "group", items: [] }], true],
		["a list that starts with a flat item", [{ value: "a" }, { value: "group", items: [] }], false],
	])("classifies %s", (_name, items, expected) => {
		expect(isGroupedItems(items)).toBe(expected);
	});
});

describe("hasNullItemLabel", () => {
	it("finds a labelled null item in a group", () => {
		const items = [
			{
				value: "group-1",
				items: [
					{ value: "a", label: "A" },
					{ value: null, label: "Select" },
				],
			},
		];

		expect(hasNullItemLabel(items as unknown as SelectItems)).toBe(true);
	});

	it("finds none when a group's null item has no label", () => {
		const items = [
			{
				value: "group-1",
				items: [
					{ value: null, label: null },
					{ value: "a", label: "A" },
				],
			},
		];

		expect(hasNullItemLabel(items as unknown as SelectItems)).toBe(false);
	});

	it("finds none when no group holds a null item", () => {
		const items = [
			{
				value: "group-1",
				items: [{ value: "a", label: "A" }],
			},
		];

		expect(hasNullItemLabel(items as unknown as SelectItems)).toBe(false);
	});

	it("reads groups whose heading has another key", () => {
		const items = [
			{
				heading: "group-1",
				items: [
					{ value: "a", label: "A" },
					{ value: null, label: "Select" },
				],
			},
		];

		expect(hasNullItemLabel(items as unknown as SelectItems)).toBe(true);
	});

	it("finds none when no flat item is null", () => {
		const items = [
			{ value: "a", label: "A" },
			{ value: "b", label: "B" },
		];

		expect(hasNullItemLabel(items)).toBe(false);
	});

	it("finds a null key in a record of labels, and none without items", () => {
		expect(hasNullItemLabel({ null: "None" })).toBe(true);
		expect(hasNullItemLabel(undefined)).toBe(false);
	});
});

describe("resolveSelectedLabel", () => {
	it("resolves a label from record and grouped items", () => {
		expect(resolveSelectedLabel("a", { a: "Apple" })).toBe("Apple");
		expect(resolveSelectedLabel("b", { a: "Apple" })).toBe("b");
		const groups = [{ value: "Fruits", items: [{ value: "a", label: "Apple" }] }];
		expect(resolveSelectedLabel("a", groups)).toBe("Apple");
	});

	it("stops at the first grouped item that matches, even when its label is null", () => {
		const readLaterItems = vi.fn(() => [{ value: "a", label: "Later label" }]);
		const items = [
			{ items: [{ value: "a", label: null }] },
			{
				get items() {
					return readLaterItems();
				},
			},
		];

		expect(resolveSelectedLabel("a", items as unknown as SelectItems)).toBe("a");
		expect(readLaterItems).not.toHaveBeenCalled();
	});

	it("resolves a flat item's label when the item has an unrelated items field", () => {
		const items = [{ value: "a", label: "A", items: "metadata" }];

		expect(resolveSelectedLabel("a", items as unknown as SelectItems)).toBe("A");
	});

	it("prefers itemToStringLabel, then the value's own label", () => {
		expect(resolveSelectedLabel("a", { a: "Apple" }, () => "custom")).toBe("custom");
		expect(resolveSelectedLabel({ value: "a", label: "Own" }, { a: "Apple" })).toBe("Own");
	});

	it("matches an object value by its value field, else shows it as text", () => {
		const items = [{ value: "a", label: "Apple" }];
		expect(resolveSelectedLabel({ value: "a" }, items)).toBe("Apple");
		expect(resolveSelectedLabel({ value: "z" }, items)).toBe("z");
		expect(resolveSelectedLabel("z", items)).toBe("z");
		expect(resolveSelectedLabel(7, undefined)).toBe("7");
	});

	describe("with record items named like Object.prototype members", () => {
		it("falls back to the value as text when it names an Object.prototype member", () => {
			const items = { sans: "Sans-serif", serif: "Serif", mono: "Monospace" };

			expect(resolveSelectedLabel("constructor", items)).toBe("constructor");
			expect(resolveSelectedLabel("toString", items)).toBe("toString");
			expect(resolveSelectedLabel("hasOwnProperty", items)).toBe("hasOwnProperty");
			expect(resolveSelectedLabel("__proto__", items)).toBe("__proto__");
		});

		it("resolves an own key that names an Object.prototype member", () => {
			const items = { constructor: "Custom constructor", sans: "Sans-serif" };

			expect(resolveSelectedLabel("constructor", items)).toBe("Custom constructor");
		});

		it("falls back to the value as text when an own key has a nullish label", () => {
			expect(resolveSelectedLabel("sans", { sans: undefined } as unknown as SelectItems)).toBe(
				"sans",
			);
			expect(resolveSelectedLabel("sans", { sans: null } as unknown as SelectItems)).toBe("sans");
		});
	});
});

describe("resolveMultipleLabels", () => {
	it("resolves each selected value's label in order", () => {
		expect(resolveMultipleLabels(["b", "a"], { a: "A", b: "B" })).toEqual(["B", "A"]);
	});
});

describe("openSelectionAnchor", () => {
	const facts = {
		previous: { values: ["a", "b", "c"], anchor: "c" },
		comparer: defaultItemEquality,
		multiple: false,
	};

	it("moves to the value once an item new at its index holds it", () => {
		expect(openSelectionAnchor({ ...facts, values: ["a", "b", "c", "d"], value: "d" })).toBe("d");
		expect(openSelectionAnchor({ ...facts, values: ["d", "b"], value: "d" })).toBe("d");
	});

	it("stays when the value's item was already there, or no item holds it", () => {
		expect(openSelectionAnchor({ ...facts, values: ["a", "b"], value: "b" })).toBe("c");
		expect(openSelectionAnchor({ ...facts, values: ["a", "b", "x"], value: "z" })).toBe("c");
	});

	it("compares items with the comparer, and reads a list value in multiple mode", () => {
		const byId = (a: unknown, b: unknown) => (a as { id: string }).id === (b as { id: string }).id;
		expect(
			openSelectionAnchor({
				previous: { values: [{ id: "a" }], anchor: null },
				values: [{ id: "a" }],
				value: { id: "a" },
				comparer: byId,
				multiple: false,
			}),
		).toBe(null);
		const value = ["d"];
		expect(
			openSelectionAnchor({ ...facts, multiple: true, values: ["a", "b", "c", "d"], value }),
		).toBe(value);
	});
});

describe("isHiddenInputNeeded", () => {
	const none = { inField: false, name: undefined, autoComplete: undefined, required: false };

	it("is false when the list takes no part in a form", () => {
		expect(isHiddenInputNeeded(none)).toBe(false);
		expect(isHiddenInputNeeded({ ...none, name: "", autoComplete: "" })).toBe(false);
	});

	it.each([
		{ fact: "inField", facts: { inField: true } },
		{ fact: "name", facts: { name: "fruit" } },
		{ fact: "autoComplete", facts: { autoComplete: "country" } },
		{ fact: "required", facts: { required: true } },
	])("is true with $fact", ({ facts }) => {
		expect(isHiddenInputNeeded({ ...none, ...facts })).toBe(true);
	});
});

describe("matchItemText", () => {
	const values = [{ id: "fr", name: "France" }, { id: "de", name: "Germany" }, "it"];
	const strings = {
		itemToStringValue: (item: unknown) => (item as { id: string }).id ?? String(item),
		itemToStringLabel: (item: unknown) => (item as { name: string }).name ?? String(item),
		labelAt: (index: number) => ["Le pays", "Deutschland", "Italia"][index],
	};

	it("matches a serialized value or a label, ignoring case, before a rendered label", () => {
		expect(matchItemText("DE", values, strings)).toBe(1);
		expect(matchItemText("france", values, strings)).toBe(0);
		expect(matchItemText("deutschland", values, strings)).toBe(1);
		expect(matchItemText("italia", values, strings)).toBe(2);
	});

	it("returns -1 for a text that names no item", () => {
		expect(matchItemText("Spain", values, strings)).toBe(-1);
	});
});

describe("resolveValueDisplay", () => {
	it("shows the placeholder only while nothing is selected and items don't label null", () => {
		expect(resolveValueDisplay(null, false, true, undefined)).toEqual({ placeholder: true });
		expect(hasNullItemLabel({ null: "None" })).toBe(true);
		expect(resolveValueDisplay(null, false, true, [{ value: null, label: "None" }])).toEqual({
			placeholder: false,
			labels: ["None"],
		});
		expect(resolveValueDisplay(["a", "b"], true, true, { a: "A", b: "B" })).toEqual({
			placeholder: false,
			labels: ["A", "B"],
		});
	});

	it("shows the value's label without a placeholder, through itemToStringLabel when given", () => {
		expect(resolveValueDisplay(null, false, false, undefined)).toEqual({
			placeholder: false,
			labels: [""],
		});
		expect(resolveValueDisplay("a", true, true, undefined, (value) => `#${String(value)}`)).toEqual(
			{ placeholder: false, labels: ["#a"] },
		);
	});
});
