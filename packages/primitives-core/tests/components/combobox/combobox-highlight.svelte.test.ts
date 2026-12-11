// ComboboxHighlight as the input moves it: typing (and composing) highlights the first match with
// autoHighlight and otherwise returns the highlight to the input, a selection and a chip's removal
// move it, and an inline list starts on its selection and puts it aside while the input is blurred.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { ComboboxChipStore, createComboboxItems } from "../../../src/components/combobox/index.js";
import { OrderedItems } from "../../../src/foundation/collection/index.js";
import { type PlatformTypes, REASONS } from "../../../src/foundation/kernel/index.js";
import { createComboboxUser } from "../../kit/kit-combobox.svelte.js";
import { createFakePlatform } from "../../kit/kit-fake-platform.js";
import { event } from "../../kit/kit-stand-ins.js";

const fruits = ["apple", "banana", "cherry"];
const languages = ["JavaScript", "TypeScript", "Python", "Ruby"];

type User = ReturnType<typeof createComboboxUser>;

/** The highlighted item's value, or `null`. */
function highlighted({ store }: User): unknown {
	return store.activeIndex === null ? null : store.candidates[store.activeIndex];
}

/** A chip per selected value of `user`'s multiple combobox, in order. */
function chips(user: User) {
	const collection = new OrderedItems<PlatformTypes>({ order: createFakePlatform().order });
	const selected = user.store.value as unknown[];
	const all = selected.map(
		() => new ComboboxChipStore({ combobox: user.store, chips: { collection } }),
	);
	flushSync();
	return all;
}

describe("ComboboxHighlight", () => {
	describe("Combobox.Input with autoHighlight", () => {
		it("does not auto-highlight on initial open when no selection", () => {
			const user = createComboboxUser({ items: fruits, autoHighlight: true, defaultOpen: true });
			user.settle();
			expect(user.store.open).toBe(true);
			expect(user.store.activeIndex).toBe(null);
		});

		it("shows the selected item as selected on initial open (no active highlight)", () => {
			const user = createComboboxUser({
				items: fruits,
				defaultValue: "banana",
				autoHighlight: true,
				defaultOpen: true,
			});
			user.settle();
			expect(user.store.isSelected("banana")).toBe(true);
			expect(user.store.activeIndex).toBe(null);
		});

		it("highlights the first matching item after IME composition", () => {
			const user = createComboboxUser({
				items: fruits,
				autoHighlight: true,
				openOnInputClick: false,
			});
			user.compose("ch");
			expect(user.store.open).toBe(true);
			expect(highlighted(user)).toBe("cherry");
		});

		it("highlights the first matching item for a static list without the items prop", () => {
			const user = createComboboxUser(
				{ autoHighlight: true },
				{ rendered: () => ["alpha", "alphabet", "beta"] },
			);
			user.type("al");
			expect(highlighted(user)).toBe("alpha");
			user.type(" ");
			expect(highlighted(user)).toBe("alpha");
		});

		it("keeps the highlight across a typed Space in a grid without selecting", () => {
			const onValueChange = vi.fn();
			const user = createComboboxUser(
				{ autoHighlight: true, grid: true, onValueChange },
				{ rendered: () => ["new-york", "new-jersey", "old-town", "other"] },
			);
			user.type("new");
			expect(highlighted(user)).toBe("new-york");
			user.type(" ");
			expect(highlighted(user)).toBe("new-york");
			expect(user.store.inputText).toBe("new ");
			expect(onValueChange).not.toHaveBeenCalled();
		});

		it("does not run follow-up state changes after canceled input value changes", () => {
			const onValueChange = vi.fn();
			const onOpenChange = vi.fn();
			const onInputValueChange = vi.fn((_: string, details: { cancel(): void }) =>
				details.cancel(),
			);
			const user = createComboboxUser(
				{
					defaultValue: "apple",
					openOnInputClick: false,
					onInputValueChange,
					onOpenChange,
					onValueChange,
				},
				{ rendered: () => ["apple", "banana"] },
			);
			user.clear();
			expect(onInputValueChange).toHaveBeenCalled();
			expect(onValueChange).not.toHaveBeenCalled();
			expect(onOpenChange).not.toHaveBeenCalled();
			expect(user.store.open).toBe(false);

			onInputValueChange.mockClear();
			user.type("b");
			expect(onInputValueChange).toHaveBeenCalled();
			expect(onOpenChange).not.toHaveBeenCalled();
			expect(user.store.open).toBe(false);
		});

		it("retains highlight when query is cleared back to empty", () => {
			const user = createComboboxUser({ items: fruits, autoHighlight: true });
			user.type("a");
			expect(user.store.activeIndex).not.toBe(null);
			user.clear();
			expect(user.store.open).toBe(true);
			expect(user.store.activeIndex).not.toBe(null);
		});

		it("retains highlight when clearing the query with input-change behavior", () => {
			const user = createComboboxUser({ items: fruits, autoHighlight: true });
			user.pressOpen();
			user.type("ban");
			expect(highlighted(user)).toBe("banana");
			user.clear();
			expect(user.store.open).toBe(true);
			expect(user.store.activeIndex).not.toBe(null);
		});

		it("highlights the first matching item after typing (multiple mode)", () => {
			const user = createComboboxUser({ items: fruits, multiple: true, autoHighlight: true });
			user.type("ba");
			expect(user.store.open).toBe(true);
			expect(highlighted(user)).toBe("banana");
		});

		it("clears highlight after removing the highlighted chip while filtering (multiple mode)", () => {
			const user = createComboboxUser({
				items: fruits,
				multiple: true,
				autoHighlight: true,
				defaultOpen: true,
				defaultValue: ["apple"],
			});
			user.settle();
			user.type("a");
			expect(highlighted(user)).toBe("apple");
			chips(user)[0]!.remove(event("click"));
			user.settle();
			expect(user.store.activeIndex).toBe(null);
		});
	});

	describe("Combobox.Input selecting several", () => {
		it("keeps the active item highlighted after clearing the last selected value", () => {
			const user = createComboboxUser({ items: languages, multiple: true });
			user.pressOpen();
			user.press("JavaScript");
			user.press("TypeScript");
			user.type("pyth");
			user.press("Python");
			expect(user.store.open).toBe(false);

			user.key("ArrowDown");
			expect(user.store.open).toBe(true);
			for (const language of ["JavaScript", "TypeScript", "Python"]) {
				user.hover(language);
				user.press(language);
			}
			expect(user.store.value).toEqual([]);
			expect(highlighted(user)).toBe("Python");
			user.key("ArrowDown");
			expect(highlighted(user)).toBe("Ruby");
		});

		it("does not shift highlight to the previous selected item on Enter deselect", () => {
			const user = createComboboxUser({
				items: languages.slice(0, 3),
				multiple: true,
				defaultValue: ["JavaScript", "TypeScript"],
			});
			user.pressOpen();
			user.hover("TypeScript");
			user.enter();
			expect(user.store.value).toEqual(["JavaScript"]);
			expect(highlighted(user)).toBe("TypeScript");
		});

		it("continues ArrowDown navigation from the Enter-selected item (multiple mode)", () => {
			const user = createComboboxUser({ items: languages.slice(0, 3), multiple: true });
			user.pressOpen();
			user.hover("TypeScript");
			user.enter();
			expect(user.store.value).toEqual(["TypeScript"]);
			expect(highlighted(user)).toBe("TypeScript");
			user.key("ArrowDown");
			expect(highlighted(user)).toBe("Python");
		});

		it("clears active highlight when removing the highlighted chip item", () => {
			const user = createComboboxUser({
				items: languages.slice(0, 3),
				multiple: true,
				defaultValue: ["JavaScript", "TypeScript"],
			});
			user.pressOpen();
			user.key("ArrowDown");
			const removed = highlighted(user);
			expect(removed).not.toBe(null);
			const values = user.store.value as unknown[];
			chips(user)[values.indexOf(removed)]!.remove(event("click"));
			user.settle();
			expect(user.store.activeIndex).toBe(null);
		});
	});

	describe("Combobox.Input editing a selection", () => {
		it("keeps highlight in sync after selecting then backspacing to a single match", () => {
			const user = createComboboxUser({
				items: ["alpha", "beta", "gamma", "delta", "epsilon"],
				autoHighlight: true,
			});
			user.pressOpen();
			user.press("epsilon");
			expect(user.store.open).toBe(false);
			user.pressOpen();
			user.edit("epsilo");
			expect(user.store.candidates).toEqual(["epsilon"]);
			expect(highlighted(user)).toBe("epsilon");
		});

		it("navigates on first ArrowDown after editing selection to a new matching query", () => {
			const user = createComboboxUser({
				items: ["Apple", "Grape", "Grapefruit"],
				autoHighlight: true,
			});
			user.pressOpen();
			user.press("Apple");
			user.pressOpen();
			user.clear();
			user.type("Ape");
			expect(highlighted(user)).toBe("Grape");
			user.key("ArrowDown");
			expect(highlighted(user)).toBe("Grapefruit");
		});

		it("updates highlighted callback with newly filtered first item", () => {
			const onItemHighlighted = vi.fn();
			const user = createComboboxUser({
				items: ["banana", "apple", "apricot"],
				autoHighlight: true,
				defaultOpen: true,
				onItemHighlighted,
			});
			user.settle();
			user.key("ArrowDown");
			expect(onItemHighlighted.mock.lastCall?.[0]).toBe("banana");

			onItemHighlighted.mockClear();
			user.type("ap");
			const [value, details] = onItemHighlighted.mock.lastCall ?? [];
			expect(value).toBe("apple");
			expect(details.reason).toBe(REASONS.none);
			expect(details.index).toBe(0);
		});

		it("fires a single clearing highlight on Enter selection", () => {
			const onItemHighlighted = vi.fn();
			const user = createComboboxUser({
				items: ["Apple", "Apricot", "Banana"],
				autoHighlight: true,
				onItemHighlighted,
			});
			user.pressOpen();
			user.type("app");
			onItemHighlighted.mockClear();
			user.enter();
			expect(user.store.value).toBe("Apple");
			const values = onItemHighlighted.mock.calls.map(([value]) => value);
			expect(values.filter((value) => value === undefined)).toHaveLength(1);
			expect(values.slice(values.indexOf(undefined))).toEqual([undefined]);
		});

		it("keeps the first highlight when typing opens a kept-mounted list", () => {
			const user = createComboboxUser(
				{ items: ["apple", "apricot", "banana"], autoHighlight: true },
				{ keepMounted: true },
			);
			user.type("a");
			expect(highlighted(user)).toBe("apple");
		});
	});

	describe("an inline list", () => {
		it("highlights and scrolls the selected item into view on mount when inline (items prop)", () => {
			const scrollItem = vi.fn();
			const user = createComboboxUser(
				{ items: fruits, inline: true, open: true, defaultValue: "banana" },
				{},
				{ listFocus: { scrollItem } },
			);
			user.settle();
			expect(highlighted(user)).toBe("banana");
			expect(scrollItem).toHaveBeenLastCalledWith(user.itemElement("banana"));
		});

		it("does not restore the initial highlight after focus leaves an inline input (items prop)", () => {
			const user = createComboboxUser(
				{ items: fruits, inline: true, open: true, value: "banana" },
				{},
				{ unbound: ["open"] },
			);
			user.settle();
			expect(highlighted(user)).toBe("banana");
			user.store.inputEditing.focused();
			user.store.inputEditing.blurred();
			user.props.value = "cherry";
			user.settle();
			expect(user.store.activeIndex).toBe(null);
		});

		it("highlights again what the blur put aside once the input takes focus", () => {
			const user = createComboboxUser({
				items: fruits,
				inline: true,
				open: true,
				defaultValue: "banana",
			});
			user.settle();
			user.store.inputEditing.blurred();
			user.settle();
			expect(user.store.activeIndex).toBe(null);
			user.store.inputEditing.focused();
			user.settle();
			expect(highlighted(user)).toBe("banana");
		});

		it("keeps an always-on highlight through the input's blur", () => {
			const onItemHighlighted = vi.fn();
			const user = createComboboxUser(
				{ items: fruits, inline: true, open: true, autoHighlight: "always", onItemHighlighted },
				{},
				{ unbound: ["open"] },
			);
			user.settle();
			expect(highlighted(user)).toBe("apple");
			onItemHighlighted.mockClear();
			user.store.inputEditing.blurred();
			expect(highlighted(user)).toBe("apple");
			user.settle();
			expect(highlighted(user)).toBe("apple");
			expect(onItemHighlighted).not.toHaveBeenCalled();
		});

		it("does not apply the initial highlight when a selection resolves after blur (items prop)", () => {
			const scrollItem = vi.fn();
			const user = createComboboxUser(
				{ items: fruits, inline: true, open: true, value: null },
				{},
				{ unbound: ["open"], listFocus: { scrollItem } },
			);
			user.settle();
			user.store.inputEditing.focused();
			user.store.inputEditing.blurred();
			user.props.value = "banana";
			user.settle();
			expect(user.store.activeIndex).toBe(null);
			expect(scrollItem).not.toHaveBeenCalled();
		});

		it("does not snap the highlight to a stale index while filtering an inline list (items prop)", () => {
			const user = createComboboxUser({
				items: ["apple", "banana", "blueberry", "cherry"],
				inline: true,
				open: true,
				defaultValue: "banana",
			});
			user.settle();
			expect(highlighted(user)).toBe("banana");
			user.store.inputEditing.focused();
			user.type("b");
			expect(user.store.candidates).not.toContain("cherry");
			expect(user.store.activeIndex).toBe(null);
		});

		it("does not transfer a stale highlight when clearing an inline list without a selection (items prop)", () => {
			const user = createComboboxUser({
				items: ["apple", "banana", "blueberry", "cherry"],
				inline: true,
				open: true,
			});
			user.type("b");
			user.key("ArrowDown");
			user.key("ArrowDown");
			expect(highlighted(user)).toBe("blueberry");
			user.clear();
			expect(user.store.activeIndex).toBe(null);
		});

		it("highlights the first selected item on mount and keeps the highlight when toggling in a multiple inline list (items prop)", () => {
			const user = createComboboxUser({
				items: ["apple", "banana", "cherry", "date", "elderberry"],
				inline: true,
				open: true,
				multiple: true,
				defaultValue: ["apple", "date"],
			});
			user.settle();
			expect(highlighted(user)).toBe("apple");
			user.hover("date");
			user.press("date");
			expect(user.store.value).toEqual(["apple"]);
			expect(highlighted(user)).toBe("date");
		});

		it("does not highlight a non-selected item when an initial input value pre-filters the inline list (items prop)", () => {
			const user = createComboboxUser({
				items: ["b0", "sel", "b1", "b2", "b3"],
				inline: true,
				open: true,
				defaultValue: "sel",
				defaultInputValue: "b",
			});
			user.settle();
			expect(user.store.candidates).not.toContain("sel");
			expect(user.store.activeIndex).toBe(null);
		});

		it("does not replace a pointer highlight when the initial selection resolves after mount (items prop)", () => {
			const scrollItem = vi.fn();
			const user = createComboboxUser(
				{ items: ["apple", "cherry"], inline: true, open: true, defaultValue: "banana" },
				{},
				{ listFocus: { scrollItem } },
			);
			user.settle();
			user.hover("apple");
			user.props.items = ["apple", "banana", "cherry"];
			user.settle();
			expect(highlighted(user)).toBe("apple");
			expect(scrollItem).not.toHaveBeenCalled();
		});

		it("does not restore the initial highlight after pointer navigation is cleared (items prop)", () => {
			const scrollItem = vi.fn();
			const user = createComboboxUser(
				{ items: ["apple", "cherry"], inline: true, open: true, defaultValue: "banana" },
				{},
				{ listFocus: { scrollItem } },
			);
			user.settle();
			user.hover("apple");
			user.store.listNavigation.itemPointerLeave(
				{ touch: false, intoItem: false },
				event("pointerleave"),
			);
			user.settle();
			expect(user.store.activeIndex).toBe(null);
			user.props.items = ["apple", "banana", "cherry"];
			user.settle();
			expect(user.store.activeIndex).toBe(null);
			expect(scrollItem).not.toHaveBeenCalled();
		});

		it("emits the selected item index to onItemHighlighted on mount when inline and virtualized (items prop)", () => {
			const onItemHighlighted = vi.fn();
			const items = Array.from({ length: 50 }, (_, index) => `item-${index}`);
			const user = createComboboxUser({
				items,
				inline: true,
				open: true,
				virtualized: true,
				defaultValue: "item-30",
				onItemHighlighted,
			});
			user.settle();
			expect(onItemHighlighted).toHaveBeenCalledWith(
				"item-30",
				expect.objectContaining({ index: 30 }),
			);
		});

		it("waits for a controlled query clear to commit before restoring the selection (items prop)", () => {
			const user = createComboboxUser(
				{
					items: ["apple", "banana", "blueberry", "cherry"],
					defaultValue: "banana",
					inputValue: "b",
					defaultOpen: true,
				},
				{ insidePopup: true },
				{ unbound: ["inputValue"] },
			);
			user.settle();
			user.store.setIndices({ activeIndex: null });
			user.settle();
			user.clear();
			expect(user.store.inputText).toBe("b");
			expect(user.store.activeIndex).toBe(null);
			user.settle();
			expect(user.store.activeIndex).toBe(null);
		});
	});

	describe("results that reorder under a highlight", () => {
		const apple = { id: 1, label: "Apple" };
		const apricot = { id: 2, label: "Apricot" };
		const avocado = { id: 3, label: "Avocado" };
		const collection = (rows: (typeof apple)[]) =>
			createComboboxItems(rows, { getValue: (item) => item.id, getLabel: (item) => item.label });

		it.each([
			{
				name: "keeps the item when the selected label disappears",
				query: "Apple",
				rows: [apricot, avocado],
				selection: apple,
				expected: apricot,
			},
			{
				name: "releases the item when the input is cleared",
				query: "",
				rows: [apricot, avocado, apple],
				selection: apple,
				expected: avocado,
			},
			{
				name: "releases the item when the input adopts a new selection’s label",
				query: undefined,
				rows: [apricot, avocado, apple],
				selection: avocado,
				expected: avocado,
			},
		])("$name", ({ query, rows, selection, expected }) => {
			const onValueChange = vi.fn();
			let list = [apple, apricot, avocado];
			const user = createComboboxUser(
				{
					items: collection(list),
					value: apple.id,
					inputValue: query === undefined ? undefined : apple.label,
					filter: null,
					onValueChange,
				},
				{ rendered: () => list.map((row) => row.id) },
				{ unbound: ["value", "inputValue"] },
			);
			user.pressOpen();
			expect(user.store.inputText).toBe("Apple");
			user.key("ArrowDown");
			expect(highlighted(user)).toBe(apricot.id);

			list = rows;
			user.props.items = collection(rows);
			user.props.value = selection.id;
			user.props.inputValue = query;
			user.settle();
			expect(user.store.inputText).toBe(query ?? selection.label);
			expect(highlighted(user)).toBe(expected.id);
			user.enter();
			expect(onValueChange.mock.lastCall?.[0]).toBe(expected.id);
		});
	});
});
