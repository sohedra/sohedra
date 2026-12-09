// Autocomplete.Root (filter): resets the list scroll position to the top when typing; mode=

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import AutocompleteTree from "./fixtures/autocomplete-tree.svelte";

describe("Autocomplete.Root", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("scroll reset on input value change", () => {
		const manyItems = Array.from({ length: 50 }, (_, index) => `item-${index}`);
		const scrollingList = { style: "max-height: 100px; overflow-y: auto" };

		it("resets the list scroll position to the top when typing", async () => {
			const filteringItems = Array.from({ length: 50 }, (_, index) =>
				index < 25 ? `alpha-${index}` : `beta-${index - 25}`,
			);

			await render(AutocompleteTree, {
				items: filteringItems,
				rootProps: { openOnInputClick: true },
				listProps: scrollingList,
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

		it('mode="both": inline navigation does not reset the scroll to the top', async () => {
			await render(AutocompleteTree, {
				items: manyItems,
				rootProps: { mode: "both" },
				listProps: scrollingList,
			});

			const input = page.getByTestId("input").element() as HTMLInputElement;
			await userEvent.click(input);
			// Keep every item in the filtered list so navigation can scroll far down.
			await userEvent.type(input, "item");

			// Navigate to an item that sits below the visible viewport. Inline autocompletion
			// rewrites the input value on each step, but that must not reset the scroll to the top.
			for (let i = 0; i < 20; i += 1) {
				await userEvent.keyboard("{ArrowDown}");
			}

			const list = page.getByRole("listbox").element();
			await vi.waitFor(() => {
				expect(list.scrollTop).toBeGreaterThan(0);
			});
		});
	});

	describe("prop: filter", () => {
		it('mode="both": keeps filtering against the typed query during inline completion', async () => {
			const items = ["apple", "banana"];
			const filter = vi.fn((item: string, query: string) => item.includes(query));
			const view = await render(AutocompleteTree, {
				items,
				rootProps: { mode: "both", filter },
			});

			const input = page.getByRole("combobox").element() as HTMLInputElement;
			await userEvent.type(input, "a");
			await userEvent.keyboard("{ArrowDown}");

			expect(input).toHaveValue("apple");

			filter.mockClear();
			await view.rerender({ items: [...items, "apricot"] });

			expect(filter).toHaveBeenCalled();
			expect(filter.mock.calls.every(([, query]) => query === "a")).toBe(true);
		});

		it('mode="inline": does not call a custom filter', async () => {
			const filter = vi.fn(() => false);
			await render(AutocompleteTree, {
				items: ["apple", "banana"],
				rootProps: { mode: "inline", filter },
			});

			await userEvent.type(page.getByRole("combobox").element(), "a");

			expect(page.getByRole("option").elements()).toHaveLength(2);
			expect(filter).not.toHaveBeenCalled();
		});

		it.each(["list", "both"] as const)(
			'mode="%s": uses a custom filter instead of the locale-aware default',
			async (mode) => {
				const items = ["Isparta", "İzmir"];
				const filter = (item: string, query: string) => item[0] === query.toUpperCase();

				await render(AutocompleteTree, {
					items,
					rootProps: { mode, locale: "tr", filter },
				});

				const input = page.getByRole("combobox").element() as HTMLInputElement;
				await userEvent.type(input, "i");

				expect(page.getByRole("option", { name: "Isparta" }).element()).not.toBe(null);
				expect(page.getByRole("option", { name: "İzmir" }).query()).toBe(null);
			},
		);

		it.each(["list", "both"] as const)(
			'mode="%s": does not apply default filtering when filter is null',
			async (mode) => {
				interface Movie {
					id: string;
					title: string;
					year: number;
				}

				const asyncResults: Movie[] = [
					{ id: "1", title: "Pulp Fiction", year: 1994 },
					{ id: "2", title: "The Godfather", year: 1972 },
					{ id: "3", title: "The Dark Knight", year: 2008 },
				];

				await render(AutocompleteTree, {
					items: asyncResults,
					label: (movie: unknown) => (movie as Movie).title,
					rootProps: {
						mode,
						filter: null,
						itemToStringValue: (movie: Movie) => movie.title,
					},
				});

				const input = page.getByTestId("input").element() as HTMLInputElement;
				await userEvent.type(input, "1994");

				await vi.waitFor(() => {
					expect(page.getByRole("option").elements()).toHaveLength(3);
				});
				expect(page.getByRole("option", { name: "Pulp Fiction" }).element()).not.toBe(null);
				expect(page.getByRole("option", { name: "The Godfather" }).element()).not.toBe(null);
				expect(page.getByRole("option", { name: "The Dark Knight" }).element()).not.toBe(null);
			},
		);
	});
});
