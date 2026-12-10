// Combobox.List (highlight): highlights and scrolls the selected item into view on mount when
// inline (items prop); does not restore the initial highlight after focus leaves an inline input
// (items prop); does not apply the initial highlight when a selection resolves after blur (items…

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type {} from "#lib/components/combobox/combobox-types.js";
import { Combobox } from "#lib/components/combobox/index.js";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import ComboboxFixedQueryPopup from "./fixtures/combobox-fixed-query-popup.svelte";
import ComboboxInlineList from "./fixtures/combobox-inline-list.svelte";
import ComboboxTree from "./fixtures/combobox-tree.svelte";

const fruits = ["apple", "banana", "cherry"];

function spyScrollIntoView(onTestFinished: (fn: () => void) => void) {
	const scrollIntoView = vi.spyOn(HTMLElement.prototype, "scrollIntoView");
	onTestFinished(() => scrollIntoView.mockRestore());
	return scrollIntoView;
}

describe("Combobox.Root", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("selection behavior", () => {
		describe("single", () => {
			it("highlights and scrolls the selected item into view on mount when inline (items prop)", async ({
				onTestFinished,
			}) => {
				const scrollIntoView = spyScrollIntoView(onTestFinished);

				await render(ComboboxInlineList, { items: fruits, rootProps: { defaultValue: "banana" } });

				const input = page.getByTestId("input").element();
				const selectedItem = await vi.waitFor(() =>
					page.getByRole("option", { name: "banana" }).element(),
				);

				await vi.waitFor(() => {
					expect(selectedItem).toHaveAttribute("data-highlighted");
				});
				await vi.waitFor(() => {
					expect(input).toHaveAttribute("aria-activedescendant", selectedItem.id);
				});
				await vi.waitFor(() => {
					expect(scrollIntoView).toHaveBeenCalledWith({ block: "nearest", inline: "nearest" });
				});
			});

			it("does not restore the initial highlight after focus leaves an inline input (items prop)", async () => {
				await render(ComboboxInlineList, {
					items: fruits,
					value: "banana",
					buttons: [{ label: "Change value", value: "cherry" }],
				});
				const input = page.getByTestId("input").element();
				const banana = await vi.waitFor(() =>
					page.getByRole("option", { name: "banana" }).element(),
				);

				await vi.waitFor(() => {
					expect(banana).toHaveAttribute("data-highlighted");
				});

				await userEvent.click(input);
				await userEvent.click(page.getByRole("button", { name: "Change value" }).element());

				await vi.waitFor(() => {
					expect(input).not.toHaveAttribute("aria-activedescendant");
				});
				expect(page.getByRole("option", { name: "cherry" }).element()).not.toHaveAttribute(
					"data-highlighted",
				);
			});

			it("does not apply the initial highlight when a selection resolves after blur (items prop)", async ({
				onTestFinished,
			}) => {
				const scrollIntoView = spyScrollIntoView(onTestFinished);

				await render(ComboboxInlineList, {
					items: fruits,
					value: null,
					buttons: [{ label: "Blur target" }, { label: "Resolve selection", value: "banana" }],
				});
				const input = page.getByTestId("input").element();

				await userEvent.click(input);
				await userEvent.click(page.getByRole("button", { name: "Blur target" }).element());
				await userEvent.click(page.getByRole("button", { name: "Resolve selection" }).element());

				const selectedItem = page.getByRole("option", { name: "banana" }).element();
				expect(selectedItem).not.toHaveAttribute("data-highlighted");
				expect(input).not.toHaveAttribute("aria-activedescendant");
				expect(scrollIntoView).not.toHaveBeenCalled();
			});

			it("does not snap the highlight to a stale index while filtering an inline list (items prop)", async () => {
				// The selected item survives filtering but shifts index: `banana` is at unfiltered index
				// 1, but after typing `b` the visible list is `[banana, blueberry]` so index 1 is
				// `blueberry`.
				await render(ComboboxInlineList, {
					items: ["apple", "banana", "blueberry", "cherry"],
					rootProps: { defaultValue: "banana" },
				});

				const input = page.getByTestId("input").element();
				const banana = await vi.waitFor(() =>
					page.getByRole("option", { name: "banana" }).element(),
				);
				await vi.waitFor(() => {
					expect(banana).toHaveAttribute("data-highlighted");
				});

				await userEvent.click(input);
				await userEvent.keyboard("b");

				await vi.waitFor(() => {
					expect(page.getByRole("option", { name: "cherry" }).query()).toBe(null);
				});

				// Typing without `autoHighlight` clears the highlight; it must not be re-derived from
				// a stale unfiltered index onto a different item.
				expect(input).not.toHaveAttribute("aria-activedescendant");
				expect(page.getByRole("option", { name: "blueberry" }).element()).not.toHaveAttribute(
					"data-highlighted",
				);
			});

			it("does not transfer a stale highlight when clearing an inline list without a selection (items prop)", async () => {
				await render(ComboboxInlineList, {
					items: ["apple", "banana", "blueberry", "cherry"],
				});

				const input = page.getByTestId("input").element();
				await userEvent.type(input, "b");
				await userEvent.keyboard("{ArrowDown}{ArrowDown}");

				const blueberry = page.getByRole("option", { name: "blueberry" }).element();
				await vi.waitFor(() => {
					expect(blueberry).toHaveAttribute("data-highlighted");
				});

				await userEvent.clear(input);

				expect(input).not.toHaveAttribute("aria-activedescendant");
				expect(page.getByRole("option", { name: "banana" }).element()).not.toHaveAttribute(
					"data-highlighted",
				);
			});

			it("waits for a controlled query clear to commit before restoring the selection (items prop)", async () => {
				await render(ComboboxFixedQueryPopup);
				const input = page.getByTestId("input").element();
				const banana = await vi.waitFor(() =>
					page.getByRole("option", { name: "banana" }).element(),
				);

				await userEvent.click(page.getByRole("button", { name: "Clear highlight" }).element());
				expect(input).not.toHaveAttribute("aria-activedescendant");
				expect(banana).not.toHaveAttribute("data-highlighted");

				await userEvent.clear(input);
				expect(input).toHaveValue("b");
				expect(banana).not.toHaveAttribute("data-highlighted");

				await userEvent.click(page.getByRole("button", { name: "Rerender" }).element());
				expect(input).not.toHaveAttribute("aria-activedescendant");
				expect(banana).not.toHaveAttribute("data-highlighted");
			});

			it("highlights the first selected item on mount and keeps the highlight when toggling in a multiple inline list (items prop)", async () => {
				await render(ComboboxInlineList, {
					items: ["apple", "banana", "cherry", "date", "elderberry"],
					rootProps: { multiple: true, defaultValue: ["apple", "date"] },
				});

				const input = page.getByTestId("input").element();
				const date = await vi.waitFor(() => page.getByRole("option", { name: "date" }).element());
				const apple = page.getByRole("option", { name: "apple" }).element();

				// Initial highlight follows the first selected value in rendered order.
				await vi.waitFor(() => {
					expect(apple).toHaveAttribute("data-highlighted");
				});
				await vi.waitFor(() => {
					expect(input).toHaveAttribute("aria-activedescendant", apple.id);
				});

				// Deselecting must not jump the highlight (and scroll) to the other selected item.
				// `user.click` moves onto the item without movement, which WebKit doesn't count.
				await userEvent.hover(date);
				dispatch(date, "mousemove", { movementX: 1, movementY: 1 });
				await userEvent.click(date);

				await vi.waitFor(() => {
					expect(date).toHaveAttribute("aria-selected", "false");
				});
				expect(apple).not.toHaveAttribute("data-highlighted");
				expect(input).not.toHaveAttribute("aria-activedescendant", apple.id);
			});

			it("does not highlight a non-selected item when an initial input value pre-filters the inline list (items prop)", async () => {
				// The selected value is filtered out by the initial input value, but its unfiltered
				// index stays in range of the filtered list. Resolving that index against the
				// unfiltered list would highlight whichever item now occupies that slot.
				await render(ComboboxInlineList, {
					items: ["b0", "sel", "b1", "b2", "b3"],
					rootProps: { defaultValue: "sel", defaultInputValue: "b" },
				});

				const input = page.getByTestId("input").element();
				const b1 = await vi.waitFor(() => page.getByRole("option", { name: "b1" }).element());
				await vi.waitFor(() => {
					expect(page.getByRole("option", { name: "sel" }).query()).toBe(null);
				});

				expect(b1).not.toHaveAttribute("data-highlighted");
				expect(input).not.toHaveAttribute("aria-activedescendant");
			});

			it("does not replace a pointer highlight when the initial selection resolves after mount (items prop)", async ({
				onTestFinished,
			}) => {
				const scrollIntoView = spyScrollIntoView(onTestFinished);

				const view = await render(ComboboxInlineList, {
					items: ["apple", "cherry"],
					rootProps: { defaultValue: "banana" },
				});

				const input = page.getByTestId("input").element();
				const apple = await vi.waitFor(() => page.getByRole("option", { name: "apple" }).element());
				await userEvent.hover(apple);
				dispatch(apple, "mousemove", { movementX: 1, movementY: 1 });

				await vi.waitFor(() => {
					expect(apple).toHaveAttribute("data-highlighted");
				});

				await view.rerender({ items: ["apple", "banana", "cherry"] });
				await new Promise<void>((resolve) => {
					requestAnimationFrame(() => resolve());
				});
				await settle();

				expect(apple).toHaveAttribute("data-highlighted");
				expect(page.getByRole("option", { name: "banana" }).element()).not.toHaveAttribute(
					"data-highlighted",
				);
				expect(input).toHaveAttribute("aria-activedescendant", apple.id);
				expect(scrollIntoView).not.toHaveBeenCalled();
			});

			it("does not restore the initial highlight after pointer navigation is cleared (items prop)", async ({
				onTestFinished,
			}) => {
				const scrollIntoView = spyScrollIntoView(onTestFinished);

				const view = await render(ComboboxInlineList, {
					items: ["apple", "cherry"],
					rootProps: { defaultValue: "banana" },
				});

				const input = page.getByTestId("input").element();
				const apple = await vi.waitFor(() => page.getByRole("option", { name: "apple" }).element());
				await userEvent.hover(apple);
				dispatch(apple, "mousemove", { movementX: 1, movementY: 1 });

				await vi.waitFor(() => {
					expect(apple).toHaveAttribute("data-highlighted");
				});

				await userEvent.unhover(apple);
				await vi.waitFor(() => {
					expect(apple).not.toHaveAttribute("data-highlighted");
				});

				scrollIntoView.mockClear();
				await view.rerender({ items: ["apple", "banana", "cherry"] });

				expect(page.getByRole("option", { name: "banana" }).element()).not.toHaveAttribute(
					"data-highlighted",
				);
				expect(input).not.toHaveAttribute("aria-activedescendant");
				expect(scrollIntoView).not.toHaveBeenCalled();
			});

			it("emits the selected item index to onItemHighlighted on mount when inline and virtualized (items prop)", async () => {
				const onItemHighlighted = vi.fn();
				const items = Array.from({ length: 50 }, (_, index) => `item-${index}`);

				await render(ComboboxInlineList, {
					items,
					indexed: true,
					rootProps: { virtualized: true, defaultValue: "item-30", onItemHighlighted },
				});

				await vi.waitFor(() => {
					expect(onItemHighlighted).toHaveBeenCalledWith(
						"item-30",
						expect.objectContaining({ index: 30 }),
					);
				});
			});
		});
	});

	describe("highlight when results reorder", () => {
		const apple = { id: 1, label: "Apple" };
		const apricot = { id: 2, label: "Apricot" };
		const avocado = { id: 3, label: "Avocado" };
		const collection = (rows: (typeof apple)[]) =>
			Combobox.createItems(rows, { getValue: (item) => item.id, getLabel: (item) => item.label });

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
		])("$name", async ({ query, rows, selection, expected }) => {
			const onValueChange = vi.fn();
			const props = (
				inputValue: string | undefined,
				items: ReturnType<typeof collection>,
				value: number,
				list: (typeof apple)[],
			) => ({
				rendered: list.map((row) => ({ value: row.id, text: row.label, key: row.id })),
				rootProps: { items, value, inputValue, filter: null, onValueChange },
			});
			const view = await render(
				ComboboxTree,
				props(
					query === undefined ? undefined : apple.label,
					collection([apple, apricot, avocado]),
					apple.id,
					[apple, apricot, avocado],
				),
			);
			const input = page.getByRole("combobox");
			await userEvent.click(input);
			await expect.element(input).toHaveValue("Apple");
			await userEvent.keyboard("{ArrowDown}");
			await expect
				.element(page.getByRole("option", { name: "Apricot" }))
				.toHaveAttribute("data-highlighted");

			await view.rerender(props(query, collection(rows), selection.id, rows));

			await expect.element(input).toHaveValue(query ?? selection.label);
			await expect
				.element(page.getByRole("option", { name: expected.label }))
				.toHaveAttribute("data-highlighted");
			await userEvent.keyboard("{Enter}");
			expect(onValueChange.mock.lastCall?.[0]).toBe(expected.id);
		});
	});
});
