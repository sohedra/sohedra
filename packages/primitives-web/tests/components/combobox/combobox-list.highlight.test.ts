// Combobox.List (highlight): highlights and scrolls the selected item into view on mount when
// inline (items prop); does not restore the initial highlight after focus leaves an inline input
// (items prop); keeps or releases the highlighted item when results reorder.

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type {} from "#lib/components/combobox/combobox-types.js";
import { Combobox } from "#lib/components/combobox/index.js";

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
