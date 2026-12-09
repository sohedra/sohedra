// Autocomplete.Root (keyboard): closes popup on Tab after selecting with Enter and typing again;
// fills the input with the highlighted item on Space while the input is empty

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { tabOnto } from "../../kit/kit-keyboard.js";
import AutocompleteTree from "./fixtures/autocomplete-tree.svelte";

describe("Autocomplete.Root", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("keyboard interactions", () => {
		it("closes popup on Tab after selecting with Enter and typing again", async () => {
			await render(AutocompleteTree, {
				items: ["alpha", "alpine", "beta"],
				rootProps: { autoHighlight: true },
				withButton: true,
			});

			const input = page.getByRole("combobox").element() as HTMLInputElement;

			await userEvent.click(input);
			await userEvent.type(input, "al");

			const firstOption = await vi.waitFor(() =>
				page.getByRole("option", { name: "alpha" }).element(),
			);
			expect(firstOption).toHaveAttribute("data-highlighted");

			await userEvent.keyboard("{Enter}");
			expect(input.value).toBe("alpha");

			await vi.waitFor(() => {
				expect(page.getByRole("listbox").query()).toBe(null);
			});

			await userEvent.clear(input);
			await userEvent.type(input, "a");

			await vi.waitFor(() => {
				expect(page.getByRole("listbox").query()).not.toBe(null);
			});

			await tabOnto(page.getByTestId("button").element());

			await vi.waitFor(() => {
				expect(page.getByRole("listbox").query()).toBe(null);
			});
		});

		it("fills the input with the highlighted item on Space while the input is empty", async () => {
			const onValueChange = vi.fn();
			await render(AutocompleteTree, { items: ["alpha", "beta"], rootProps: { onValueChange } });
			const input = page.getByRole("combobox").element() as HTMLInputElement;
			await userEvent.click(input);
			await userEvent.keyboard("{ArrowDown}");
			const alpha = page.getByRole("option", { name: "alpha" });
			await expect.element(alpha).toBeInTheDocument();
			await userEvent.keyboard("{ArrowDown}");
			await expect.element(alpha).toHaveAttribute("data-highlighted");
			expect(input.value).toBe("");

			await userEvent.keyboard(" ");

			expect(input.value).toBe("alpha");
			expect(onValueChange.mock.lastCall?.[0]).toBe("alpha");
		});
	});
});
