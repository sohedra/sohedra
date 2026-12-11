// ComboboxSelectedIndex and the highlight it anchors: the first selected item in rendered order
// that an opening highlights and scrolls to, a value changed while closed or open, a query clear
// returning to it (a new selection stays highlighted), and a multiple anchor that moves.
import { describe, expect, it, vi } from "vitest";

import { REASONS } from "../../../src/foundation/kernel/index.js";
import { createComboboxUser } from "../../kit/kit-combobox.svelte.js";

const fruits = ["apple", "banana", "cherry"];

type User = ReturnType<typeof createComboboxUser>;

/** The highlighted item's value, or `null`. */
function highlighted({ store }: User): unknown {
	return store.activeIndex === null ? null : store.candidates[store.activeIndex];
}

/** A multiple combobox whose input sits inside the popup, which a trigger opens. */
function multiplePopup(props: Record<string, unknown> = {}, items: readonly string[] = fruits) {
	return createComboboxUser(
		{ items, multiple: true, defaultValue: ["apple", "banana"], ...props },
		{ insidePopup: true },
	);
}

describe("ComboboxSelectedIndex", () => {
	describe("a single selection", () => {
		it("highlights and scrolls the selected item into view on first open (no items prop)", () => {
			const scrollItem = vi.fn();
			const user = createComboboxUser(
				{ defaultValue: "banana" },
				{ rendered: () => fruits },
				{ listFocus: { scrollItem } },
			);
			user.pressOpen();
			expect(highlighted(user)).toBe("banana");
			expect(scrollItem.mock.calls).toEqual([[user.itemElement("banana")]]);
		});

		it("restores the highlight and scroll to the selected item when the query is cleared", () => {
			const scrollItem = vi.fn();
			const user = createComboboxUser(
				{ items: fruits, defaultValue: "banana" },
				{ insidePopup: true },
				{ listFocus: { scrollItem } },
			);
			user.pressOpen();
			user.type("cherry");
			expect(user.store.candidates).toEqual(["cherry"]);
			scrollItem.mockClear();
			user.clear();
			expect(highlighted(user)).toBe("banana");
			expect(scrollItem).toHaveBeenLastCalledWith(user.itemElement("banana"));
		});

		it("restores the selected direct item after its registration index changes", () => {
			const onItemHighlighted = vi.fn();
			const user = createComboboxUser(
				{ defaultValue: "banana", defaultOpen: true, autoHighlight: true, onItemHighlighted },
				{ insidePopup: true, rendered: (store) => (store.inputText ? ["cherry"] : fruits) },
			);
			user.settle();
			user.type("c");
			user.hover("cherry");
			expect(highlighted(user)).toBe("cherry");
			onItemHighlighted.mockClear();
			user.clear();
			expect(highlighted(user)).toBe("banana");
			expect(onItemHighlighted.mock.lastCall?.[0]).toBe("banana");
			const misplaced = onItemHighlighted.mock.calls.filter(
				([item, details]) => item != null && fruits.indexOf(item) !== details.index,
			);
			expect(misplaced).toEqual([]);
		});

		it("does not navigate kept-mounted items while controlled closed", () => {
			const user = createComboboxUser(
				{ items: ["apple", "banana"], open: false, autoHighlight: true },
				{ keepMounted: true },
				{ unbound: ["open"] },
			);
			user.type("banana");
			expect(user.store.activeIndex).toBe(null);
		});

		it("restores the selected item with the input outside the popup", () => {
			const user = createComboboxUser(
				{ items: fruits, value: "banana", defaultOpen: true },
				{},
				{ unbound: ["value"] },
			);
			user.settle();
			user.type("cherry");
			expect(user.store.candidates).not.toContain("banana");
			user.clear();
			expect(highlighted(user)).toBe("banana");
		});

		it("asks to scroll to programmatic highlights after the filtered list changes", () => {
			const scrollItem = vi.fn();
			const items = Array.from(
				{ length: 200 },
				(_, index) => `item-${String(index).padStart(3, "0")}`,
			);
			const user = createComboboxUser(
				{ items, defaultValue: "item-180", autoHighlight: true },
				{ insidePopup: true },
				{ listFocus: { scrollItem } },
			);
			user.pressOpen();
			user.type("9");
			expect(highlighted(user)).toBe("item-009");
			expect(scrollItem).toHaveBeenLastCalledWith(user.itemElement("item-009"));
			user.clear();
			expect(highlighted(user)).toBe("item-180");
			expect(scrollItem).toHaveBeenLastCalledWith(user.itemElement("item-180"));
		});

		it("restores the selected item instead of the first item when clearing with autoHighlight", () => {
			const user = createComboboxUser(
				{ items: fruits, defaultValue: "banana", autoHighlight: true },
				{ insidePopup: true },
			);
			user.pressOpen();
			user.type("a");
			expect(highlighted(user)).toBe("apple");
			user.clear();
			expect(highlighted(user)).toBe("banana");
		});

		it("emits onItemHighlighted for the selected item when the query is cleared", () => {
			const onItemHighlighted = vi.fn();
			const user = createComboboxUser(
				{ items: fruits, defaultValue: "banana", onItemHighlighted },
				{ insidePopup: true },
			);
			user.pressOpen();
			user.type("cherry");
			onItemHighlighted.mockClear();
			user.clear();
			expect(onItemHighlighted).toHaveBeenCalledWith(
				"banana",
				expect.objectContaining({ reason: REASONS.none, index: 1 }),
			);
		});

		it("restores the selected item through an externally virtualized list", () => {
			const items = Array.from(
				{ length: 100 },
				(_, index) => `item-${String(index).padStart(3, "0")}`,
			);
			const onItemHighlighted = vi.fn();
			const user = createComboboxUser(
				{ items, defaultValue: "item-080", virtualized: true, onItemHighlighted },
				{ insidePopup: true },
			);
			user.pressOpen();
			user.type("item-000");
			onItemHighlighted.mockClear();
			user.clear();
			expect(onItemHighlighted).toHaveBeenCalledWith(
				"item-080",
				expect.objectContaining({ index: 80 }),
			);
			expect(highlighted(user)).toBe("item-080");
		});

		it("consumes a query-clear restore when the selected item is absent", () => {
			const onItemHighlighted = vi.fn();
			let includeSelected = true;
			const user = createComboboxUser(
				{ defaultValue: "banana", defaultOpen: true, autoHighlight: true, onItemHighlighted },
				{
					insidePopup: true,
					rendered: (store) =>
						store.inputText ? ["apple"] : includeSelected ? fruits : ["apple", "cherry"],
				},
			);
			user.settle();
			user.type("a");
			expect(user.store.activeIndex).toBe(0);
			includeSelected = false;
			onItemHighlighted.mockClear();
			user.clear();
			expect(user.store.candidates).toEqual(["apple", "cherry"]);
			expect(user.store.activeIndex).toBe(null);
			expect(onItemHighlighted.mock.calls.some(([item]) => item === "banana")).toBe(false);
		});

		it.each([
			[
				"clears selectedIndex when the value is cleared externally while closed (no items prop)",
				null,
			],
			[
				"clears selectedIndex when the value is set to an unmatched value while closed (no items prop)",
				"dragonfruit",
			],
		])("%s", (_, next) => {
			const user = createComboboxUser({ value: "banana" }, { rendered: () => fruits });
			user.pressOpen();
			expect(user.store.selectedIndex).toBe(1);
			user.escape();
			expect(user.store.open).toBe(false);
			user.props.value = next;
			user.settle();
			expect(user.store.selectedIndex).toBe(null);
			user.pressOpen();
			expect(user.store.activeIndex).toBe(null);
		});

		it("registers selectedIndex before opening with a keepMounted portal (no items prop)", () => {
			const user = createComboboxUser(
				{ defaultValue: "banana" },
				{ rendered: () => fruits, keepMounted: true },
			);
			user.settle();
			expect(user.store.open).toBe(false);
			expect(user.store.selectedIndex).toBe(1);
		});

		it("does not highlight the previous item after the value changes while open (no items prop)", () => {
			const onItemHighlighted = vi.fn();
			const user = createComboboxUser(
				{ value: "banana", onItemHighlighted },
				{ rendered: () => fruits },
			);
			user.pressOpen();
			expect(user.store.selectedIndex).toBe(1);
			user.props.value = "cherry";
			user.settle();
			expect(user.store.open).toBe(true);
			user.escape();
			expect(user.store.selectedIndex).toBe(2);
			onItemHighlighted.mockClear();
			user.pressOpen();
			expect(highlighted(user)).toBe("cherry");
			expect(onItemHighlighted.mock.calls.some(([item]) => item === "banana")).toBe(false);
		});

		it("re-highlights the selection on reopen when the value object is recreated with equal contents (no items prop)", () => {
			const onItemHighlighted = vi.fn();
			const rows = [
				{ id: 1, label: "apple" },
				{ id: 2, label: "banana" },
				{ id: 3, label: "cherry" },
			];
			const user = createComboboxUser(
				{
					value: { id: 2, label: "banana" },
					isItemEqualToValue: (a: { id: number }, b: { id: number }) => a.id === b.id,
					itemToStringLabel: (row: { label: string }) => row.label,
					onItemHighlighted,
				},
				{ rendered: () => rows },
				{ unbound: ["value"] },
			);
			user.pressOpen();
			expect(highlighted(user)).toBe(rows[1]);
			user.escape();
			user.props.value = { id: 2, label: "banana" };
			user.settle();
			onItemHighlighted.mockClear();
			user.pressOpen();
			expect(highlighted(user)).toBe(rows[1]);
			expect(onItemHighlighted.mock.calls.some(([row]) => row && row.id !== 2)).toBe(false);
		});
	});

	describe("a multiple selection's anchor", () => {
		it("opens with an empty input and highlights the first selected item (input inside popup)", () => {
			const onItemHighlighted = vi.fn();
			const user = multiplePopup({ onItemHighlighted });
			user.pressOpen();
			expect(user.store.inputText).toBe("");
			expect(highlighted(user)).toBe("apple");
			expect(onItemHighlighted).toHaveBeenCalledWith(
				"apple",
				expect.objectContaining({ reason: REASONS.none, index: 0 }),
			);
		});

		it("anchors the highlight to the first selected item in rendered order regardless of value order", () => {
			const user = multiplePopup({ defaultValue: ["banana", "apple", "cherry"] });
			user.pressOpen();
			expect(highlighted(user)).toBe("apple");
		});

		it("anchors the highlight to the first selected item with individually rendered items", () => {
			const user = createComboboxUser(
				{ multiple: true, defaultValue: ["banana", "apple", "cherry"] },
				{ rendered: () => fruits },
			);
			user.pressOpen();
			expect(highlighted(user)).toBe("apple");
		});

		it("anchors to the first selected item in rendered order across groups", () => {
			const user = createComboboxUser({
				items: [
					{ value: "Vegetables", items: ["artichoke", "spinach"] },
					{ value: "Fruits", items: ["apple", "plum"] },
				],
				multiple: true,
				defaultValue: ["spinach", "plum"],
			});
			user.pressOpen();
			expect(highlighted(user)).toBe("spinach");
		});

		it("keeps the highlight on an item a controlled value refused to select", () => {
			const user = createComboboxUser(
				{ items: fruits, multiple: true, value: ["apple"], onValueChange: () => {} },
				{ insidePopup: true },
				{ unbound: ["value"] },
			);
			user.pressOpen();
			user.type("banana");
			user.hover("banana");
			user.press("banana");
			expect(user.store.inputText).toBe("");
			expect(user.store.isSelected("banana")).toBe(false);
			expect(highlighted(user)).toBe("banana");
		});

		it("anchors to the first selected item when opened with the keyboard", () => {
			const user = multiplePopup({ defaultValue: ["banana", "cherry"] });
			user.key("ArrowDown");
			expect(user.store.open).toBe(true);
			expect(highlighted(user)).toBe("banana");
		});

		it("continues arrow navigation from the anchor rather than the top of the list", () => {
			const user = multiplePopup({ defaultValue: ["banana", "cherry"] });
			user.pressOpen();
			expect(highlighted(user)).toBe("banana");
			user.key("ArrowDown");
			expect(highlighted(user)).toBe("cherry");
			user.key("ArrowUp");
			expect(highlighted(user)).toBe("banana");
		});

		it("keeps the toggled item highlighted when selecting with the keyboard while filtering", () => {
			const user = multiplePopup();
			user.pressOpen();
			user.type("cherry");
			user.key("ArrowDown");
			expect(highlighted(user)).toBe("cherry");
			user.enter();
			expect(user.store.inputText).toBe("");
			expect(highlighted(user)).toBe("cherry");
		});

		it("moves the anchor when the anchor item value changes", () => {
			let rendered = fruits;
			const user = createComboboxUser(
				{ multiple: true, defaultValue: ["apple", "cherry"] },
				{ rendered: () => rendered, keepMounted: true },
			);
			user.settle();
			expect(user.store.selectedIndex).toBe(0);
			rendered = ["date", "banana", "cherry"];
			user.settle();
			expect(user.store.selectedIndex).toBe(2);
		});

		it("moves the anchor to the next selected item when the anchor item leaves the list", () => {
			let rendered = fruits;
			const user = createComboboxUser(
				{ multiple: true, defaultValue: ["apple", "cherry"] },
				{ rendered: () => rendered, keepMounted: true },
			);
			user.settle();
			expect(user.store.selectedIndex).toBe(0);
			rendered = ["banana", "cherry"];
			user.settle();
			expect(user.store.selectedIndex).toBe(1);
		});

		it("restores the anchor rather than the toggled item when deselecting while filtering", () => {
			const user = multiplePopup();
			user.pressOpen();
			user.type("banana");
			user.press("banana");
			expect(user.store.inputText).toBe("");
			expect(highlighted(user)).toBe("apple");
			expect(user.store.activeIndex).toBe(0);
		});

		it("restores the highlight to the first selected item when clearing (input inside popup)", () => {
			const onItemHighlighted = vi.fn();
			const user = multiplePopup({ onItemHighlighted });
			user.pressOpen();
			user.type("banana");
			onItemHighlighted.mockClear();
			user.clear();
			expect(highlighted(user)).toBe("apple");
			expect(onItemHighlighted).toHaveBeenCalledExactlyOnceWith(
				"apple",
				expect.objectContaining({ reason: REASONS.none, index: 0 }),
			);
		});

		it("keeps the toggled item highlighted when deselecting a selected item", () => {
			const user = multiplePopup();
			user.pressOpen();
			expect(highlighted(user)).toBe("apple");
			user.hover("banana");
			user.press("banana");
			expect(user.store.value).toEqual(["apple"]);
			expect(user.store.open).toBe(true);
			expect(highlighted(user)).toBe("banana");
			expect(user.store.activeIndex).toBe(1);
		});

		it("clears the highlight when filtering deselects the only selected item", () => {
			const user = multiplePopup({ defaultValue: ["banana"] });
			user.pressOpen();
			user.type("banana");
			user.press("banana");
			expect(user.store.inputText).toBe("");
			expect(user.store.value).toEqual([]);
			expect(user.store.activeIndex).toBe(null);
		});

		it("clears a closing query and restores the first selected item on reopen", () => {
			const onItemHighlighted = vi.fn();
			const user = multiplePopup({ onItemHighlighted });
			user.pressOpen();
			user.type("cherry");
			user.escape();
			expect(user.store.open).toBe(false);
			onItemHighlighted.mockClear();
			user.pressOpen();
			expect(user.store.inputText).toBe("");
			expect(highlighted(user)).toBe("apple");
			expect(onItemHighlighted).toHaveBeenCalledWith(
				"apple",
				expect.objectContaining({ reason: REASONS.none, index: 0 }),
			);
		});

		it("scrolls the first selected item into view when clearing (input inside popup)", () => {
			const scrollItem = vi.fn();
			const items = Array.from({ length: 100 }, (_, index) => `item ${index}`);
			const user = createComboboxUser(
				{ items, multiple: true, defaultValue: ["item 90", "item 80"] },
				{ insidePopup: true },
				{ listFocus: { scrollItem } },
			);
			user.pressOpen();
			user.type("item 0");
			scrollItem.mockClear();
			user.clear();
			expect(highlighted(user)).toBe("item 80");
			expect(user.store.activeIndex).toBe(80);
			expect(scrollItem.mock.calls).toEqual([[user.itemElement("item 80")]]);
		});

		it("restores the highlight when clearing with the input outside the popup", () => {
			const user = createComboboxUser({
				items: fruits,
				multiple: true,
				defaultValue: ["apple", "banana"],
			});
			user.pressOpen();
			user.type("banana");
			user.clear();
			expect(highlighted(user)).toBe("apple");
		});
	});
});
