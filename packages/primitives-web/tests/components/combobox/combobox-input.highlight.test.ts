// Combobox.Input (highlight): highlights the first matching item after typing (single mode);
// highlights the first matching item after IME composition; keeps gridcell typeahead active across
// Space in row mode without selecting; clears active highlight when removing the highlighted chip…

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { enterValue } from "../../kit/kit-form.js";
import { nextFrame } from "../../kit/kit-frames.js";
import ComboboxGridRows from "./fixtures/combobox-grid-rows.svelte";
import ComboboxTree from "./fixtures/combobox-tree.svelte";

const fruits = ["apple", "banana", "cherry"];

describe("Combobox.Root", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("prop: autoHighlight", () => {
		it("highlights the first matching item after typing (single mode)", async () => {
			await render(ComboboxTree, {
				items: fruits,
				rootProps: { autoHighlight: true },
			});

			const input = page.getByRole("combobox").element() as HTMLInputElement;
			await userEvent.type(input, "ch");

			const cherry = await vi.waitFor(() => page.getByRole("option", { name: "cherry" }).element());
			expect(input).toHaveAttribute("aria-activedescendant", cherry.id);
		});

		it("highlights the first matching item after IME composition", async () => {
			await render(ComboboxTree, {
				items: fruits,
				rootProps: { autoHighlight: true, openOnInputClick: false },
			});

			const input = page.getByRole("combobox").element() as HTMLInputElement;
			dispatch(input, "compositionstart");
			// React's `onChange` on a text input is Svelte's `oninput`.
			enterValue(input, "ch");
			dispatch(input, "compositionend", { data: "ch" });

			await vi.waitFor(() => expect(page.getByRole("listbox").element()).not.toBe(null));
			const cherry = await vi.waitFor(() => page.getByRole("option", { name: "cherry" }).element());
			await vi.waitFor(() => expect(input).toHaveAttribute("aria-activedescendant", cherry.id));
		});

		it("keeps gridcell typeahead active across Space in row mode without selecting", async () => {
			const onValueChange = vi.fn();
			await render(ComboboxGridRows, {
				rows: [
					["new-york", "new-jersey"],
					["old-town", "other"],
				],
				label: (value: string) => value.replace("-", " "),
				rootProps: { autoHighlight: true, defaultOpen: false, onValueChange },
			});

			const input = page.getByRole("combobox").element();
			await userEvent.type(input, "new");

			const newYork = page.getByRole("gridcell", { name: "new york" }).element();
			await vi.waitFor(() => expect(newYork).toHaveAttribute("data-highlighted"));
			expect(input).toHaveAttribute("aria-activedescendant", newYork.id);

			await userEvent.type(input, " ");
			expect(newYork).toHaveAttribute("data-highlighted");
			expect(input).toHaveAttribute("aria-activedescendant", newYork.id);
			expect(input).toHaveValue("new ");
			expect(onValueChange.mock.calls.length > 0).toBe(false);
		});

		// Class instances, so the shim's `$state` props don't proxy them and a default value stays
		// the same object as its item.
		class Language {
			readonly id: string;
			readonly value: string;

			constructor(id: string, value: string) {
				this.id = id;
				this.value = value;
			}
		}

		const languages = [
			new Language("js", "JavaScript"),
			new Language("ts", "TypeScript"),
			new Language("py", "Python"),
			new Language("rb", "Ruby"),
		];

		const languageLabel = (item: unknown) => (item as Language).value;

		it("clears active highlight when removing the highlighted chip item", async () => {
			const items = languages.slice(0, 3);
			await render(ComboboxTree, {
				items,
				label: languageLabel,
				keyed: true,
				withChips: true,
				chipLabels: true,
				rootProps: { multiple: true, defaultValue: [items[0], items[1]] },
			});

			const input = page.getByTestId("input").element();
			await userEvent.click(input);
			await vi.waitFor(() => expect(page.getByRole("listbox").element()).not.toBe(null));

			await userEvent.keyboard("{ArrowDown}");

			await vi.waitFor(() => {
				expect(input).toHaveAttribute("aria-activedescendant");
			});

			const highlightedOption = document.getElementById(
				input.getAttribute("aria-activedescendant")!,
			);
			const highlightedLabel = highlightedOption?.textContent;
			expect(highlightedLabel).not.toBe(null);

			await userEvent.click(
				page
					.getByRole("button", {
						name: `Remove ${highlightedLabel as string}`,
						includeHidden: true,
					})
					.element(),
			);

			await vi.waitFor(() => {
				expect(input.getAttribute("aria-activedescendant")).toBe(null);
			});
		});

		it("keeps the first highlight when typing opens a kept-mounted list", async () => {
			await render(ComboboxTree, {
				items: ["apple", "apricot", "banana"],
				rootProps: { autoHighlight: true },
				portalProps: { keepMounted: true },
			});
			const input = page.getByTestId("input");
			(input.element() as HTMLElement).focus();

			await userEvent.keyboard("a");
			const apple = page.getByRole("option", { name: "apple" });
			await expect.element(apple).toBeInTheDocument();
			// The highlight must survive the list opening.
			await nextFrame();

			expect(apple.element()).toHaveAttribute("data-highlighted");
		});
	});
});
