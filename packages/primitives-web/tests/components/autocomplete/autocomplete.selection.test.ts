// Autocomplete.Item: calls onClick when clicked with a pointer; calls onClick when selected with
// Enter key (via root interaction); does not expose data-selected when reopening after a value is
// chosen

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import AutocompleteTree from "./fixtures/autocomplete-tree.svelte";

describe("Autocomplete.Item", () => {
	describe("prop: onClick", () => {
		it("calls onClick when clicked with a pointer", async () => {
			const handleClick = vi.fn();
			await render(AutocompleteTree, {
				items: ["apple", "banana"],
				rootProps: { openOnInputClick: true },
				itemProps: { onclick: handleClick },
			});

			const input = page.getByTestId("input").element();
			await userEvent.click(input);

			const option = page.getByRole("option", { name: "banana" }).element();
			await userEvent.click(option);

			expect(handleClick.mock.calls.length).toBe(1);
		});

		it("calls onClick when selected with Enter key (via root interaction)", async () => {
			const handleClick = vi.fn();
			await render(AutocompleteTree, {
				items: ["one", "two"],
				rootProps: { openOnInputClick: true },
				itemProps: { onclick: handleClick },
			});

			const input = page.getByTestId("input").element();
			await userEvent.click(input);
			await vi.waitFor(() => expect(page.getByRole("listbox").element()).not.toBe(null));

			// Move highlight to an option then press Enter to select it
			await userEvent.keyboard("{ArrowDown}");
			await userEvent.keyboard("{ArrowDown}");
			await userEvent.keyboard("{Enter}");

			expect(handleClick.mock.calls.length).toBe(1);
		});
	});

	it("does not expose data-selected when reopening after a value is chosen", async () => {
		await render(AutocompleteTree, {
			rendered: ["apple", "banana"],
			rootProps: { openOnInputClick: true },
		});

		const input = page.getByTestId("input").element();

		await userEvent.click(input);
		await userEvent.click(page.getByRole("option", { name: "banana" }).element());
		await userEvent.click(input);

		await vi.waitFor(() =>
			expect(page.getByRole("option", { name: "banana" }).element()).not.toHaveAttribute(
				"data-selected",
			),
		);
	});
});
