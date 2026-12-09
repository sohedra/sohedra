// Combobox.List (filter): keeps the selected index unset when the selected item is outside the
// rendered limit; limits the number of items displayed when no groups are used; limits the number
// of items displayed when groups are used; respects limit when filtering items; stops filtering…

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { enterValue } from "../../kit/kit-form.js";
import { settle } from "../../kit/kit-frames.js";
import { createOwner } from "../../kit/kit-owner.svelte.js";
import ComboboxGroupedCollection from "./fixtures/combobox-grouped-collection.svelte";
import ComboboxQueryFiltered from "./fixtures/combobox-query-filtered.svelte";
import ComboboxScrollContainers from "./fixtures/combobox-scroll-containers.svelte";
import ComboboxTree from "./fixtures/combobox-tree.svelte";

describe("Combobox.Root", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("prop: limit", () => {
		it("keeps the selected index unset when the selected item is outside the rendered limit", async () => {
			await render(ComboboxTree, {
				items: ["apple", "banana", "cherry", "date"],
				withProbe: true,
				rootProps: { limit: 2, defaultValue: "date" },
			});

			expect(page.getByTestId("selected-index").element()).toHaveTextContent("null");

			await userEvent.click(page.getByRole("combobox").element());

			expect(page.getByRole("option").elements()).toHaveLength(2);
			expect(page.getByTestId("selected-index").element()).toHaveTextContent("null");
			expect(page.getByRole("option", { name: "apple" }).element()).not.toHaveAttribute(
				"data-highlighted",
			);
			expect(page.getByRole("option", { name: "banana" }).element()).not.toHaveAttribute(
				"data-highlighted",
			);
		});

		it("limits the number of items displayed when no groups are used", async () => {
			await render(ComboboxTree, {
				items: ["apple", "banana", "cherry", "date", "elderberry"],
				rootProps: { limit: 3, defaultOpen: true },
			});

			// Should only show the first 3 items
			expect(page.getByRole("option", { name: "apple" }).element()).not.toBe(null);
			expect(page.getByRole("option", { name: "banana" }).element()).not.toBe(null);
			expect(page.getByRole("option", { name: "cherry" }).element()).not.toBe(null);
			expect(page.getByRole("option", { name: "date" }).query()).toBe(null);
			expect(page.getByRole("option", { name: "elderberry" }).query()).toBe(null);
		});

		it("limits the number of items displayed when groups are used", async () => {
			await render(ComboboxGroupedCollection, {
				groups: [
					{ value: "citrus", items: ["orange", "lemon", "lime"] },
					{ value: "berries", items: ["strawberry", "blueberry", "raspberry"] },
				],
				rootProps: { limit: 4, defaultOpen: true },
			});

			// Should show first 4 items across groups
			expect(page.getByRole("option", { name: "orange" }).element()).not.toBe(null);
			expect(page.getByRole("option", { name: "lemon" }).element()).not.toBe(null);
			expect(page.getByRole("option", { name: "lime" }).element()).not.toBe(null);
			expect(page.getByRole("option", { name: "strawberry" }).element()).not.toBe(null);
			// These should be limited out
			expect(page.getByRole("option", { name: "blueberry" }).query()).toBe(null);
			expect(page.getByRole("option", { name: "raspberry" }).query()).toBe(null);

			// Group labels should still be visible
			expect(page.getByText("citrus", { exact: true }).element()).not.toBe(null);
			expect(page.getByText("berries", { exact: true }).element()).not.toBe(null);
		});

		it("respects limit when filtering items", async () => {
			await render(ComboboxTree, {
				items: ["apple", "apricot", "avocado", "banana", "blueberry"],
				rootProps: { limit: 2, defaultOpen: true },
			});

			const input = page.getByTestId("input").element();

			// Type 'a' to filter items starting with 'a'
			await userEvent.type(input, "a");
			await settle();

			// Should only show first 2 filtered items
			expect(page.getByRole("option", { name: "apple" }).element()).not.toBe(null);
			expect(page.getByRole("option", { name: "apricot" }).element()).not.toBe(null);
			expect(page.getByRole("option", { name: "avocado" }).query()).toBe(null);
			expect(page.getByRole("option", { name: "banana" }).query()).toBe(null);
			expect(page.getByRole("option", { name: "blueberry" }).query()).toBe(null);
		});

		it("stops filtering grouped items once the limit is reached", async () => {
			const filter = vi.fn((itemValue: string, query: string) => itemValue.startsWith(query));

			await render(ComboboxGroupedCollection, {
				groups: [
					{ value: "groupA", items: ["banana", "apple", "apricot", "avocado"] },
					{ value: "groupB", items: ["artichoke", "banana", "blueberry"] },
				],
				rootProps: { filter, limit: 2, defaultOpen: true },
			});

			filter.mockClear();

			await userEvent.type(page.getByTestId("input").element(), "a");
			await settle();

			const filteredItemValues = filter.mock.calls.map(([itemValue]) => itemValue);

			expect(filteredItemValues).not.toContain("avocado");
			expect(filteredItemValues).not.toContain("artichoke");
			expect(page.getByRole("option", { name: "apple" }).element()).not.toBe(null);
			expect(page.getByRole("option", { name: "apricot" }).element()).not.toBe(null);
			expect(page.getByRole("option", { name: "avocado" }).query()).toBe(null);
			expect(page.getByRole("option", { name: "artichoke" }).query()).toBe(null);
		});

		it("shows all items when limit is -1 (default)", async () => {
			await render(ComboboxTree, {
				items: ["apple", "banana", "cherry", "date", "elderberry"],
				rootProps: { limit: -1, defaultOpen: true },
			});

			// Should show all items
			expect(page.getByRole("option", { name: "apple" }).element()).not.toBe(null);
			expect(page.getByRole("option", { name: "banana" }).element()).not.toBe(null);
			expect(page.getByRole("option", { name: "cherry" }).element()).not.toBe(null);
			expect(page.getByRole("option", { name: "date" }).element()).not.toBe(null);
			expect(page.getByRole("option", { name: "elderberry" }).element()).not.toBe(null);
		});

		it("handles limit of 0 gracefully", async () => {
			await render(ComboboxTree, {
				items: ["apple", "banana", "cherry"],
				rootProps: { limit: 0, defaultOpen: true },
			});

			// Should show no items
			expect(page.getByRole("option", { name: "apple" }).query()).toBe(null);
			expect(page.getByRole("option", { name: "banana" }).query()).toBe(null);
			expect(page.getByRole("option", { name: "cherry" }).query()).toBe(null);
		});

		it("preserves order of items when applying limit across groups", async () => {
			await render(ComboboxGroupedCollection, {
				groups: [
					{ value: "groupA", items: ["A1", "A2"] },
					{ value: "groupB", items: ["B1", "B2", "B3"] },
				],
				rootProps: { limit: 3, defaultOpen: true },
			});

			// Should show first 3 items in order: A1, A2, B1
			expect(page.getByRole("option", { name: "A1" }).element()).not.toBe(null);
			expect(page.getByRole("option", { name: "A2" }).element()).not.toBe(null);
			expect(page.getByRole("option", { name: "B1" }).element()).not.toBe(null);
			expect(page.getByRole("option", { name: "B2" }).query()).toBe(null);
			expect(page.getByRole("option", { name: "B3" }).query()).toBe(null);
		});

		it("does not limit items when not using items prop", async () => {
			await render(ComboboxTree, {
				rendered: ["apple", "banana", "cherry", "date", "elderberry"].map((value) => ({
					value,
					text: value,
				})),
				rootProps: { limit: 2, defaultOpen: true },
			});

			// Should show all items because limit only works with items prop
			expect(page.getByRole("option", { name: "apple" }).element()).not.toBe(null);
			expect(page.getByRole("option", { name: "banana" }).element()).not.toBe(null);
			expect(page.getByRole("option", { name: "cherry" }).element()).not.toBe(null);
			expect(page.getByRole("option", { name: "date" }).element()).not.toBe(null);
			expect(page.getByRole("option", { name: "elderberry" }).element()).not.toBe(null);
		});

		it("updates displayed items when limit changes", async () => {
			const view = await render(ComboboxTree, {
				items: ["apple", "banana", "cherry", "date"],
				rootProps: { limit: 2, defaultOpen: true },
			});

			// Initially shows 2 items
			expect(page.getByRole("option", { name: "apple" }).element()).not.toBe(null);
			expect(page.getByRole("option", { name: "banana" }).element()).not.toBe(null);
			expect(page.getByRole("option", { name: "cherry" }).query()).toBe(null);
			expect(page.getByRole("option", { name: "date" }).query()).toBe(null);

			// Update limit to 3
			await view.rerender({ rootProps: { limit: 3, defaultOpen: true } });
			await settle();

			// Now shows 3 items
			expect(page.getByRole("option", { name: "apple" }).element()).not.toBe(null);
			expect(page.getByRole("option", { name: "banana" }).element()).not.toBe(null);
			expect(page.getByRole("option", { name: "cherry" }).element()).not.toBe(null);
			expect(page.getByRole("option", { name: "date" }).query()).toBe(null);
		});
	});

	describe("scroll reset on input value change", () => {
		const manyItems = Array.from({ length: 50 }, (_, index) => `item-${index}`);
		const filteringItems = Array.from({ length: 50 }, (_, index) =>
			index < 25 ? `alpha-${index}` : `beta-${index - 25}`,
		);

		it("resets the list scroll position to the top when the query changes", async () => {
			await render(ComboboxTree, {
				items: filteringItems,
				listProps: { style: "max-height: 100px; overflow-y: auto" },
			});

			const input = page.getByTestId("input").element();
			await userEvent.click(input);

			const list = page.getByRole("listbox").element();
			list.scrollTop = 40;
			expect(list.scrollTop).toBeGreaterThan(0);

			// Remove the current first item while keeping enough matches for the list to scroll.
			await userEvent.type(input, "b");

			await vi.waitFor(() => {
				expect(list.scrollTop).toBe(0);
			});
		});

		it("resets manually filtered children without deferring the reset until hover", async () => {
			await render(ComboboxQueryFiltered, {
				items: filteringItems,
				controlled: true,
				listProps: { style: "max-height: 100px; overflow-y: auto" },
			});
			const input = page.getByTestId("input").element();
			await userEvent.click(input);

			const list = page.getByRole("listbox").element();
			list.scrollTop = 40;
			expect(list.scrollTop).toBeGreaterThan(0);

			await userEvent.type(input, "b");

			await vi.waitFor(() => {
				expect(list.scrollTop).toBe(0);
			});

			// A later highlight must not consume a typed-input reset that should already be cleared.
			list.scrollTop = 40;
			const visibleOption = page.getByRole("option", { name: "beta-5" }).element();
			dispatch(visibleOption, "mousemove", { movementX: 1, movementY: 1 });
			await vi.waitFor(() => {
				expect(visibleOption).toHaveAttribute("data-highlighted");
			});
			expect(list.scrollTop).toBe(40);
		});

		it("resets the scroll position of a scrollable wrapper around the list", async () => {
			await render(ComboboxScrollContainers, { items: manyItems, layout: "viewport" });

			const input = page.getByTestId("input").element();
			await userEvent.click(input);

			const viewport = page.getByTestId("viewport").element();
			viewport.scrollTop = 40;
			expect(viewport.scrollTop).toBeGreaterThan(0);

			await userEvent.type(input, "item-1");

			await vi.waitFor(() => {
				expect(viewport.scrollTop).toBe(0);
			});
		});

		it("skips clipping ancestors when finding the scroll container", async () => {
			await render(ComboboxScrollContainers, { items: manyItems, layout: "clipped" });

			const input = page.getByTestId("input").element();
			await userEvent.click(input);

			const viewport = page.getByTestId("viewport").element();
			viewport.scrollTop = 40;
			expect(viewport.scrollTop).toBeGreaterThan(0);

			await userEvent.type(input, "item-1");

			await vi.waitFor(() => {
				expect(viewport.scrollTop).toBe(0);
			});
		});

		it("keeps the auto-highlighted first item in view after the query changes", async () => {
			await render(ComboboxTree, {
				items: manyItems,
				rootProps: { autoHighlight: true },
				listProps: { style: "max-height: 100px; overflow-y: auto" },
			});

			const input = page.getByTestId("input").element();
			await userEvent.click(input);

			const list = page.getByRole("listbox").element();
			list.scrollTop = 40;

			await userEvent.type(input, "item-1");

			await vi.waitFor(() => {
				expect(list.scrollTop).toBe(0);
			});
		});

		it("resets the scroll container when filtering reorders retained items", async () => {
			const items = Array.from({ length: 10 }, (_, index) => `item-${index}`);
			const owner = createOwner({
				inputValue: "",
				onInputValueChange: (next: string) => {
					owner.inputValue = next;
				},
				get filteredItems() {
					return owner.inputValue === "" ? items : [...items].reverse();
				},
			});

			await render(ComboboxTree, {
				rootProps: owner,
				listProps: { style: "max-height: 60px; overflow-y: auto" },
				itemProps: { style: "height: 24px" },
			});
			const input = page.getByTestId("input").element();
			await userEvent.click(input);

			const list = page.getByRole("listbox").element();
			list.scrollTop = 40;
			expect(list.scrollTop).toBeGreaterThan(0);

			await userEvent.type(input, "x");

			await vi.waitFor(() => {
				expect(page.getByRole("option").elements()[0]).toHaveTextContent("item-9");
			});
			await vi.waitFor(() => {
				expect(list.scrollTop).toBe(0);
			});
		});

		it("resets only the nearest scrollable wrapper when composed in a scrollable dialog", async () => {
			await render(ComboboxScrollContainers, {
				items: manyItems,
				layout: "inline-dialog",
			});

			const input = page.getByTestId("input").element();
			const dialog = page.getByTestId("dialog").element();
			const viewport = page.getByTestId("viewport").element();
			await userEvent.click(input);
			dialog.scrollTop = 150;
			viewport.scrollTop = 40;
			const dialogScrollTop = dialog.scrollTop;
			expect(dialog.scrollTop).toBeGreaterThan(0);
			expect(viewport.scrollTop).toBeGreaterThan(0);

			// An edit without keystrokes: real typing scrolls the dialog to show the caret, which the
			// original's synthetic keys don't.
			enterValue(input, "item-1", { inputType: "insertText", data: "item-1" });

			await vi.waitFor(() => {
				expect(viewport.scrollTop).toBe(0);
			});
			expect(dialog.scrollTop).toBe(dialogScrollTop);
		});

		it("does not reset a surrounding dialog", async () => {
			await render(ComboboxScrollContainers, {
				items: manyItems,
				layout: "portal-dialog",
			});

			const input = page.getByTestId("input").element();
			const dialog = page.getByTestId("dialog").element();
			await userEvent.click(input);
			dialog.scrollTop = dialog.scrollHeight;
			const dialogScrollTop = dialog.scrollTop;
			expect(dialogScrollTop).toBeGreaterThan(0);

			await userEvent.keyboard("item-1");

			expect(dialog.scrollTop).toBe(dialogScrollTop);
		});
	});
});
