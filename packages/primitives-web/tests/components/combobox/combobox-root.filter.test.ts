// Combobox.Root (filter): uses custom filter to narrow results; resets filtered results after
// selecting when using a custom search stringifier; resets external filteredItems when reopening
// after a selection; uses filteredItems when items prop is omitted; highlights the externally…

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { settle } from "../../kit/kit-frames.js";
import { createOwner } from "../../kit/kit-owner.svelte.js";
import ComboboxFilteredItemsSearch from "./fixtures/combobox-filtered-items-search.svelte";
import ComboboxGroupedCollection from "./fixtures/combobox-grouped-collection.svelte";
import ComboboxGroupedResults from "./fixtures/combobox-grouped-results.svelte";
import ComboboxMultilingualFilter from "./fixtures/combobox-multilingual-filter.svelte";
import ComboboxRenderCount from "./fixtures/combobox-render-count.svelte";
import ComboboxTree from "./fixtures/combobox-tree.svelte";

describe("Combobox.Root", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("prop: filter", () => {
		it("uses custom filter to narrow results", async () => {
			const items = ["alpha", "beta", "alphabet", "alpine"];
			const startsWith = (item: string, q: string) => item.toLowerCase().startsWith(q);

			await render(ComboboxTree, {
				items,
				rootProps: { filter: (item: unknown, q: string) => startsWith(String(item), q) },
			});

			const input = page.getByTestId("input").element();
			await userEvent.type(input, "alp");
			await settle();

			// Only beta should be filtered out
			expect(page.getByText("beta", { exact: true }).query()).toBe(null);
			expect(page.getByText("alpha", { exact: true }).query()).not.toBe(null);
			expect(page.getByText("alphabet", { exact: true }).query()).not.toBe(null);
			expect(page.getByText("alpine", { exact: true }).query()).not.toBe(null);
		});

		it("resets filtered results after selecting when using a custom search stringifier", async () => {
			await render(ComboboxMultilingualFilter, {});
			const input = page.getByRole("combobox").element();

			await userEvent.click(input);
			await vi.waitFor(() => page.getByRole("listbox").element());

			await userEvent.type(input, "tonari");

			await vi.waitFor(() => {
				expect(page.getByRole("option", { name: "Spirited Away" }).query()).toBe(null);
			});

			await userEvent.click(page.getByRole("option", { name: "My Neighbor Totoro" }).element());

			await vi.waitFor(() => {
				expect(page.getByRole("listbox").query()).toBe(null);
			});

			await userEvent.click(input);
			await vi.waitFor(() => page.getByRole("listbox").element());

			await vi.waitFor(() => {
				expect(page.getByRole("option", { name: "Spirited Away" }).query()).not.toBe(null);
			});
		});
	});

	describe("prop: filteredItems", () => {
		it("resets external filteredItems when reopening after a selection", async () => {
			await render(ComboboxFilteredItemsSearch, {});
			const input = page.getByRole("combobox").element();

			await userEvent.click(input);
			await userEvent.type(input, "one");

			await vi.waitFor(() => {
				expect(page.getByRole("option", { name: "orange" }).query()).toBe(null);
			});

			await userEvent.click(page.getByRole("option", { name: "apple" }).element());

			await vi.waitFor(() => {
				expect(page.getByRole("listbox").query()).toBe(null);
			});

			await userEvent.click(input);

			await vi.waitFor(() => {
				expect(page.getByRole("option", { name: "orange" }).query()).not.toBe(null);
			});
		});

		it("uses filteredItems when items prop is omitted", async () => {
			const fruits = ["Apple", "Banana", "Cherry"];
			const owner = createOwner({
				filteredItems: fruits,
				value: null as string | null,
				onValueChange: (value: string | null) => {
					owner.value = value;
				},
			});

			await render(ComboboxTree, {
				keyed: true,
				positionerProps: { sideOffset: 4 },
				rootProps: owner,
			});
			const input = page.getByTestId("input").element();

			await userEvent.click(input);
			await vi.waitFor(() => page.getByRole("listbox").element());
			await userEvent.click(page.getByRole("option", { name: "Apple" }).element());

			await vi.waitFor(() => {
				expect(page.getByRole("listbox").query()).toBe(null);
			});

			await userEvent.click(input);
			await vi.waitFor(() => page.getByRole("listbox").element());

			await vi.waitFor(() => {
				expect(page.getByRole("option", { name: "Banana" }).query()).not.toBe(null);
			});
		});

		it("highlights the externally filtered item order when filtering reorders items", async () => {
			const fruits = ["Apple", "Banana", "Zucchini"];
			const onItemHighlighted = vi.fn();

			const owner = createOwner({
				autoHighlight: true,
				get filteredItems() {
					return owner.inputValue.length > 0 ? [...fruits].reverse() : fruits;
				},
				inputValue: "",
				onInputValueChange: (value: string) => {
					owner.inputValue = value;
				},
				onItemHighlighted,
			});

			await render(ComboboxTree, {
				keyed: true,
				positionerProps: { sideOffset: 4 },
				rootProps: owner,
			});
			const input = page.getByTestId("input").element();

			await userEvent.click(input);
			await vi.waitFor(() => expect(page.getByRole("listbox").element()).not.toBe(null));

			onItemHighlighted.mockClear();

			await userEvent.type(input, "a");

			await vi.waitFor(() => {
				expect(onItemHighlighted.mock.calls.length).toBeGreaterThan(0);
			});

			const [highlightedValue] = onItemHighlighted.mock.lastCall ?? [];
			expect(highlightedValue).toBe("Zucchini");
		});

		it("opens a reordered external list at the selected value in rendered-list coordinates", async () => {
			const fruits = ["Apple", "Banana", "Cherry"];
			const onItemHighlighted = vi.fn();

			await render(ComboboxTree, {
				items: fruits,
				keyed: true,
				rootProps: {
					filteredItems: ["Cherry", "Apple"],
					multiple: true,
					defaultValue: ["Apple"],
					onItemHighlighted,
				},
			});

			await userEvent.click(page.getByRole("combobox").element());

			const apple = await vi.waitFor(() => page.getByRole("option", { name: "Apple" }).element());
			const cherry = page.getByRole("option", { name: "Cherry" }).element();
			await vi.waitFor(() => expect(apple).toHaveAttribute("data-highlighted"));
			expect(cherry).not.toHaveAttribute("data-highlighted");
			expect(onItemHighlighted.mock.lastCall?.[0]).toBe("Apple");
		});

		it("resets an initially empty external result when opening a grouped selection", async () => {
			const groups = [
				{ value: "Fruits", items: ["Apple", "Banana"] },
				{ value: "Vegetables", items: ["Carrot"] },
			];

			await render(ComboboxGroupedCollection, {
				groups,
				rootProps: { filteredItems: [], defaultValue: "Banana" },
			});

			expect(page.getByTestId("input").element()).toHaveValue("Banana");

			await userEvent.click(page.getByTestId("input").element());

			await expect.poll(() => page.getByRole("option").elements()).toHaveLength(3);
			expect(page.getByRole("option", { name: "Banana" }).element()).toHaveAttribute(
				"aria-selected",
				"true",
			);
		});

		it.each([
			{ name: "single", multiple: false },
			{ name: "multiple", multiple: true },
		])("keeps the navigated item for an equivalent $name selection", async ({ multiple }) => {
			const groups = ["A", "B", "C"].map((name) => ({ name, items: [{ name }] }));
			const onItemHighlighted = vi.fn();
			const onValueChange = vi.fn();
			const selection = () => (multiple ? [{ name: "A" }] : { name: "A" });
			const rootProps = (filteredItems: typeof groups) => ({
				filteredItems,
				multiple,
				value: selection(),
				isItemEqualToValue: (a: { name: string }, b: { name: string }) => a.name === b.name,
				itemToStringLabel: (item: { name: string }) => item.name,
				onValueChange,
				onItemHighlighted,
			});
			const view = await render(ComboboxGroupedResults, { rootProps: rootProps(groups) });
			const input = page.getByRole("combobox");
			await userEvent.click(input);
			await expect
				.element(page.getByRole("option", { name: "A" }))
				.toHaveAttribute("data-highlighted");
			await userEvent.keyboard("{ArrowDown}");
			const b = page.getByRole("option", { name: "B" }).element();
			expect(b).toHaveAttribute("data-highlighted");
			onItemHighlighted.mockClear();

			await view.rerender({ rootProps: rootProps([groups[1]!, groups[2]!, groups[0]!]) });
			await expect
				.element(page.getByRole("option", { name: "B" }))
				.toHaveAttribute("data-highlighted");
			await view.rerender({ rootProps: rootProps([groups[2]!, groups[1]!, groups[0]!]) });
			await expect
				.element(page.getByRole("option", { name: "B" }))
				.toHaveAttribute("data-highlighted");

			expect(
				onItemHighlighted.mock.calls.map(([value, details]) => [value.name, details.index]),
			).toEqual([
				["B", 0],
				["B", 1],
			]);
			await userEvent.keyboard("{Enter}");
			expect(onValueChange.mock.lastCall?.[0]).toEqual(
				multiple ? [{ name: "A" }, { name: "B" }] : { name: "B" },
			);
		});

		it("does not re-render the list while typing when the external result is unchanged", async () => {
			const renderItem = vi.fn((_item: string) => "");
			await render(ComboboxRenderCount, {
				items: ["apple", "banana", "cherry"],
				onRender: renderItem,
			});
			expect(renderItem).toHaveBeenCalled();
			renderItem.mockClear();
			const input = page.getByTestId("input");

			await userEvent.type(input, "b");

			await expect.element(input).toHaveValue("b");
			expect(page.getByRole("option").elements()).toHaveLength(3);
			expect(renderItem).not.toHaveBeenCalled();
		});
	});

	describe("prop: openOnInputClick", () => {
		it("keeps the popup open on a second input click by default", async () => {
			await render(ComboboxTree, { rendered: [{ value: "a", text: "a" }] });

			const input = page.getByTestId("input").element();
			await userEvent.click(input);
			await vi.waitFor(() => expect(page.getByRole("listbox").element()).not.toBe(null));

			// Click input again should not toggle closed automatically
			await userEvent.click(input);
			await vi.waitFor(() => expect(page.getByRole("listbox").element()).not.toBe(null));
		});

		it("does not open on input click when false, but opens on typing", async () => {
			await render(ComboboxTree, {
				rendered: [{ value: "a", text: "a" }],
				rootProps: { openOnInputClick: false },
			});

			const input = page.getByTestId("input").element();
			await userEvent.click(input);
			expect(page.getByRole("listbox").query()).toBe(null);

			await userEvent.type(input, "a");
			expect(page.getByRole("listbox").query()).not.toBe(null);
		});
	});

	it.each([
		{ name: "trailing space", selectedLabel: "Apple " },
		{ name: "leading space", selectedLabel: " Apple" },
		{ name: "leading and trailing spaces", selectedLabel: "  Apple  " },
	])("shows all options on open when the selected label has $name", async ({ selectedLabel }) => {
		await render(ComboboxTree, {
			items: [selectedLabel, "Banana", "Cherry"],
			rootProps: { defaultValue: selectedLabel },
		});
		const input = page.getByRole("combobox");
		await expect.element(input).toHaveValue(selectedLabel);

		await userEvent.click(input);
		await expect.element(page.getByRole("listbox")).toBeInTheDocument();
		expect(page.getByRole("option").elements()).toHaveLength(3);
		await expect.element(input).toHaveValue(selectedLabel);

		await userEvent.clear(input);
		await userEvent.type(input, "Ban");
		await expect.poll(() => page.getByRole("option").elements()).toHaveLength(1);
		expect(page.getByRole("option", { name: "Banana" }).element()).not.toBe(null);
	});

	it("shows all options on reopen after selecting an object item whose label has surrounding spaces", async () => {
		const items = [
			{ label: "Apple ", value: "apple" },
			{ label: "Banana", value: "banana" },
			{ label: "Cherry", value: "cherry" },
		];
		await render(ComboboxTree, {
			items,
			label: (item: unknown) => (item as { label: string }).label,
		});
		const input = page.getByRole("combobox");
		await userEvent.click(input);
		await expect.element(page.getByRole("listbox")).toBeInTheDocument();

		await userEvent.click(page.getByRole("option", { name: /Apple/ }));
		await expect.element(page.getByRole("listbox")).not.toBeInTheDocument();
		await expect.element(input).toHaveValue("Apple ");

		await userEvent.click(input);
		await expect.element(page.getByRole("listbox")).toBeInTheDocument();
		expect(page.getByRole("option").elements()).toHaveLength(3);
	});
});
