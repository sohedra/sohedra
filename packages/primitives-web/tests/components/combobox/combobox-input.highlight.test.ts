// Combobox.Input (highlight): does not auto-highlight on initial open when no selection; shows the
// selected item as selected on initial open (no active highlight); highlights the first matching
// item after typing (single mode); highlights the first matching item after IME composition…

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type { ComboboxRootChangeEventDetails } from "#lib/components/combobox/combobox-types.js";

import { dispatch } from "../../kit/kit-events.js";
import { enterValue } from "../../kit/kit-form.js";
import { settle, nextFrame } from "../../kit/kit-frames.js";
import ComboboxGridRows from "./fixtures/combobox-grid-rows.svelte";
import ComboboxTree from "./fixtures/combobox-tree.svelte";

const fruits = ["apple", "banana", "cherry"];

describe("Combobox.Root", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("prop: autoHighlight", () => {
		it("does not auto-highlight on initial open when no selection", async () => {
			await render(ComboboxTree, {
				items: fruits,
				rootProps: { autoHighlight: true, defaultOpen: true },
			});

			const input = page.getByRole("combobox").element() as HTMLInputElement;
			expect(page.getByRole("listbox").element()).not.toBe(null);
			expect(input).not.toHaveAttribute("aria-activedescendant");
		});

		it("shows the selected item as selected on initial open (no active highlight)", async () => {
			await render(ComboboxTree, {
				items: fruits,
				rootProps: { defaultValue: "banana", autoHighlight: true, defaultOpen: true },
			});

			const input = page.getByRole("combobox").element() as HTMLInputElement;
			const banana = page.getByRole("option", { name: "banana" }).element();

			expect(banana).toHaveAttribute("aria-selected", "true");
			// Highlight is applied only after filtering begins
			expect(input).not.toHaveAttribute("aria-activedescendant");
		});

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

		it("highlights the first matching item for a static list without the items prop", async () => {
			await render(ComboboxTree, {
				rendered: ["alpha", "alphabet", "beta"].map((value) => ({ value, text: value })),
				rootProps: { autoHighlight: true },
			});

			const input = page.getByRole("combobox").element();
			await userEvent.type(input, "al");

			const alpha = page.getByRole("option", { name: "alpha" }).element();
			await vi.waitFor(() => expect(alpha).toHaveAttribute("data-highlighted"));
			expect(input).toHaveAttribute("aria-activedescendant", alpha.id);

			await userEvent.type(input, " ");
			expect(alpha).toHaveAttribute("data-highlighted");
			expect(input).toHaveAttribute("aria-activedescendant", alpha.id);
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

		it("does not run follow-up state changes after canceled input value changes", async () => {
			const onValueChange = vi.fn();
			const onOpenChange = vi.fn();
			const onInputValueChange = vi.fn(
				(_value: string, details: ComboboxRootChangeEventDetails) => {
					details.cancel();
				},
			);

			await render(ComboboxTree, {
				rendered: ["apple", "banana"].map((value) => ({ value, text: value })),
				rootProps: {
					defaultValue: "apple",
					openOnInputClick: false,
					onInputValueChange,
					onOpenChange,
					onValueChange,
				},
			});

			const input = page.getByRole("combobox").element();

			await userEvent.clear(input);

			expect(onInputValueChange).toHaveBeenCalled();
			expect(onValueChange).not.toHaveBeenCalled();
			expect(onOpenChange).not.toHaveBeenCalled();
			expect(page.getByRole("listbox").query()).toBe(null);

			onInputValueChange.mockClear();
			onOpenChange.mockClear();

			await userEvent.type(input, "b");

			expect(onInputValueChange).toHaveBeenCalled();
			expect(onOpenChange).not.toHaveBeenCalled();
			expect(page.getByRole("listbox").query()).toBe(null);
		});

		it("retains highlight when query is cleared back to empty", async () => {
			await render(ComboboxTree, {
				items: fruits,
				rootProps: { autoHighlight: true },
			});

			const input = page.getByRole("combobox").element() as HTMLInputElement;

			await userEvent.type(input, "a");
			await vi.waitFor(() => {
				expect(page.getByRole("listbox").query()).not.toBe(null);
			});
			await vi.waitFor(() => expect(input).toHaveAttribute("aria-activedescendant"));

			await userEvent.clear(input);
			await vi.waitFor(() => expect(page.getByRole("listbox").element()).not.toBe(null));
			await vi.waitFor(() => expect(input).toHaveAttribute("aria-activedescendant"));
		});

		it("retains highlight when clearing the query with input-change behavior", async () => {
			await render(ComboboxTree, {
				items: fruits,
				rootProps: { autoHighlight: true },
			});

			const input = page.getByRole("combobox").element() as HTMLInputElement;
			await userEvent.click(input);
			await vi.waitFor(() => expect(page.getByRole("listbox").element()).not.toBe(null));

			await userEvent.type(input, "ban");
			await vi.waitFor(() => page.getByRole("option", { name: "banana" }).element());
			await vi.waitFor(() => expect(input).toHaveAttribute("aria-activedescendant"));
			const highlightedBefore = input.getAttribute("aria-activedescendant");
			expect(highlightedBefore).not.toBe(null);

			await userEvent.clear(input);
			await vi.waitFor(() => expect(page.getByRole("listbox").element()).not.toBe(null));
			await vi.waitFor(() => expect(input).toHaveAttribute("aria-activedescendant"));
		});

		it("highlights the first matching item after typing (multiple mode)", async () => {
			await render(ComboboxTree, {
				items: fruits,
				rootProps: { multiple: true, autoHighlight: true },
			});

			const input = page.getByRole("combobox").element() as HTMLInputElement;

			await userEvent.type(input, "ba");
			await vi.waitFor(() => {
				expect(page.getByRole("listbox").query()).not.toBe(null);
			});

			const activeId = input.getAttribute("aria-activedescendant");
			expect(activeId).not.toBe(null);
			const activeEl = document.getElementById(activeId!);
			expect(activeEl?.textContent).toBe("banana");
		});

		it("clears highlight after removing the highlighted chip while filtering (multiple mode)", async () => {
			await render(ComboboxTree, {
				items: fruits,
				withChips: true,
				chipLabels: true,
				rootProps: {
					multiple: true,
					autoHighlight: true,
					defaultOpen: true,
					defaultValue: ["apple"],
				},
			});

			const input = page.getByTestId("input").element();

			await vi.waitFor(() => {
				expect(page.getByRole("listbox").element()).not.toBe(null);
			});

			await userEvent.type(input, "a");
			await vi.waitFor(() => expect(input).toHaveAttribute("aria-activedescendant"));

			await userEvent.click(
				page.getByRole("button", { name: "Remove apple", includeHidden: true }).element(),
			);

			await vi.waitFor(() => expect(input.getAttribute("aria-activedescendant")).toBe(null));
		});

		// Class instances, so the shim's `$state` props don't proxy them and a default value stays
		// the same object as its item.
		class Language {
			constructor(
				readonly id: string,
				readonly value: string,
			) {}
		}

		const languages = [
			new Language("js", "JavaScript"),
			new Language("ts", "TypeScript"),
			new Language("py", "Python"),
			new Language("rb", "Ruby"),
		];

		const languageLabel = (item: unknown) => (item as Language).value;

		it("keeps the active item highlighted after clearing the last selected value", async () => {
			await render(ComboboxTree, {
				items: languages,
				label: languageLabel,
				keyed: true,
				rootProps: { multiple: true },
			});

			const input = page.getByTestId("input").element();

			await userEvent.click(input);
			await vi.waitFor(() => expect(page.getByRole("listbox").element()).not.toBe(null));

			await userEvent.click(page.getByRole("option", { name: "JavaScript" }).element());
			await userEvent.click(page.getByRole("option", { name: "TypeScript" }).element());

			await userEvent.type(input, "pyth");
			await userEvent.click(page.getByRole("option", { name: "Python" }).element());

			await vi.waitFor(() => expect(page.getByRole("listbox").query()).toBe(null));

			input.focus();
			await userEvent.keyboard("{ArrowDown}");
			await vi.waitFor(() => expect(page.getByRole("listbox").element()).not.toBe(null));

			await userEvent.hover(page.getByRole("option", { name: "JavaScript" }).element());

			dispatch(page.getByRole("option", { name: "JavaScript" }).element(), "mousemove", {
				movementX: 1,
				movementY: 1,
			});
			await userEvent.click(page.getByRole("option", { name: "JavaScript" }).element());
			await userEvent.hover(page.getByRole("option", { name: "TypeScript" }).element());
			dispatch(page.getByRole("option", { name: "TypeScript" }).element(), "mousemove", {
				movementX: 1,
				movementY: 1,
			});
			await userEvent.click(page.getByRole("option", { name: "TypeScript" }).element());

			const pythonOption = page.getByRole("option", { name: "Python" }).element();
			await userEvent.hover(pythonOption);
			dispatch(pythonOption, "mousemove", { movementX: 1, movementY: 1 });
			await userEvent.click(pythonOption);

			await vi.waitFor(() => {
				expect(input).toHaveAttribute("aria-activedescendant", pythonOption.id);
			});

			await userEvent.keyboard("{ArrowDown}");
			const rubyOption = page.getByRole("option", { name: "Ruby" }).element();
			await vi.waitFor(() => {
				expect(input).toHaveAttribute("aria-activedescendant", rubyOption.id);
			});
		});

		it("does not shift highlight to the previous selected item on Enter deselect", async () => {
			const items = languages.slice(0, 3);
			await render(ComboboxTree, {
				items,
				label: languageLabel,
				keyed: true,
				rootProps: { multiple: true, defaultValue: [items[0], items[1]] },
			});

			const input = page.getByTestId("input").element();

			await userEvent.click(input);
			await vi.waitFor(() => expect(page.getByRole("listbox").element()).not.toBe(null));

			const typeScriptOption = page.getByRole("option", { name: "TypeScript" }).element();
			await userEvent.hover(typeScriptOption);
			dispatch(typeScriptOption, "mousemove", { movementX: 1, movementY: 1 });
			await vi.waitFor(() => {
				expect(input).toHaveAttribute("aria-activedescendant", typeScriptOption.id);
			});

			expect(typeScriptOption).toHaveAttribute("aria-selected", "true");

			await userEvent.keyboard("{Enter}");

			await vi.waitFor(() => {
				expect(typeScriptOption).toHaveAttribute("aria-selected", "false");
			});
			expect(input).toHaveAttribute("aria-activedescendant", typeScriptOption.id);
		});

		it("continues ArrowDown navigation from the Enter-selected item (multiple mode)", async () => {
			const items = languages.slice(0, 3);
			await render(ComboboxTree, {
				items,
				label: languageLabel,
				keyed: true,
				withChips: true,
				chipLabels: true,
				rootProps: { multiple: true },
			});

			const input = page.getByTestId("input").element();
			await userEvent.click(input);
			await vi.waitFor(() => expect(page.getByRole("listbox").element()).not.toBe(null));

			const typeScriptOption = page.getByRole("option", { name: "TypeScript" }).element();
			await userEvent.hover(typeScriptOption);
			dispatch(typeScriptOption, "mousemove", { movementX: 1, movementY: 1 });
			await vi.waitFor(() => {
				expect(input).toHaveAttribute("aria-activedescendant", typeScriptOption.id);
			});

			await userEvent.keyboard("{Enter}");
			await vi.waitFor(() => {
				expect(input).toHaveAttribute("aria-activedescendant", typeScriptOption.id);
			});

			await userEvent.keyboard("{ArrowDown}");

			const pythonOption = page.getByRole("option", { name: "Python" }).element();
			await vi.waitFor(() => {
				expect(input).toHaveAttribute("aria-activedescendant", pythonOption.id);
			});
		});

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

		it("keeps highlight in sync after selecting then backspacing to a single match", async () => {
			await render(ComboboxTree, {
				items: ["alpha", "beta", "gamma", "delta", "epsilon"],
				rootProps: { autoHighlight: true },
			});

			const input = page.getByRole("combobox").element() as HTMLInputElement;
			await userEvent.click(input);
			await vi.waitFor(() => expect(page.getByRole("listbox").element()).not.toBe(null));

			// Select index 4
			await userEvent.click(page.getByRole("option", { name: "epsilon" }).element());
			await vi.waitFor(() => expect(page.getByRole("listbox").query()).toBe(null));

			// Reopen and press Backspace to narrow to a single match
			await userEvent.click(input);
			await vi.waitFor(() => expect(page.getByRole("listbox").element()).not.toBe(null));

			// Backspace once: from 'epsilon' -> 'epsilo', which should still only match 'epsilon'
			await userEvent.keyboard("{Backspace}");
			const epsilon = await vi.waitFor(() =>
				page.getByRole("option", { name: "epsilon" }).element(),
			);
			// With autoHighlight, the first (and only) item should be highlighted
			await vi.waitFor(() => expect(input).toHaveAttribute("aria-activedescendant", epsilon.id));
		});

		it("navigates on first ArrowDown after editing selection to a new matching query", async () => {
			await render(ComboboxTree, {
				items: ["Apple", "Grape", "Grapefruit"],
				rootProps: { autoHighlight: true },
			});

			const input = page.getByTestId("input").element();

			// Open and select Apple
			await userEvent.click(input);
			await vi.waitFor(() => expect(page.getByRole("listbox").element()).not.toBe(null));
			await userEvent.click(page.getByRole("option", { name: "Apple" }).element());

			// Edit input to "Ape" (matches Grape and Grapefruit)
			await userEvent.click(input);
			await userEvent.clear(input);
			await userEvent.type(input, "Ape");
			await vi.waitFor(() => expect(page.getByRole("listbox").element()).not.toBe(null));

			const grape = page.getByRole("option", { name: "Grape" }).element();
			const grapefruit = page.getByRole("option", { name: "Grapefruit" }).element();

			// With autoHighlight, first match is highlighted immediately
			await vi.waitFor(() => expect(input).toHaveAttribute("aria-activedescendant", grape.id));

			// One ArrowDown should move to the next match (no double keypress needed)
			await userEvent.keyboard("{ArrowDown}");
			await vi.waitFor(() => expect(input).toHaveAttribute("aria-activedescendant", grapefruit.id));
		});

		it("updates highlighted callback with newly filtered first item", async () => {
			const onItemHighlighted = vi.fn();

			await render(ComboboxTree, {
				items: ["banana", "apple", "apricot"],
				rootProps: { autoHighlight: true, defaultOpen: true, onItemHighlighted },
			});

			const input = page.getByRole("combobox").element();

			await vi.waitFor(() => expect(page.getByRole("listbox").element()).not.toBe(null));
			await userEvent.click(input);
			await userEvent.keyboard("{ArrowDown}");

			await vi.waitFor(() => {
				expect(onItemHighlighted.mock.calls.length).toBeGreaterThan(0);
			});
			const [initialValue] = onItemHighlighted.mock.lastCall ?? [];
			expect(initialValue).toBe("banana");

			onItemHighlighted.mockClear();

			await userEvent.type(input, "ap");

			await vi.waitFor(() => {
				expect(onItemHighlighted.mock.calls.length).toBeGreaterThan(0);
			});
			const [nextValue, data] = onItemHighlighted.mock.lastCall ?? [];
			expect(nextValue).toBe("apple");
			expect(data.reason).toBe("none");
			expect(data.index).toBe(0);
		});

		it("fires a single clearing highlight on Enter selection", async () => {
			const onItemHighlighted = vi.fn();

			await render(ComboboxTree, {
				items: ["Apple", "Apricot", "Banana"],
				rootProps: { autoHighlight: true, onItemHighlighted },
			});

			const input = page.getByRole("combobox").element();

			await userEvent.click(input);
			await vi.waitFor(() => expect(page.getByRole("listbox").element()).not.toBe(null));
			await userEvent.type(input, "app");

			// Reset history to focus on close events only.
			onItemHighlighted.mockClear();
			await userEvent.keyboard("{Enter}");
			await settle();

			const clearingCalls = onItemHighlighted.mock.calls.filter((call) => call[0] === undefined);
			expect(clearingCalls.length).toBe(1);
			const postClearCalls = onItemHighlighted.mock.calls.slice(
				onItemHighlighted.mock.calls.indexOf(clearingCalls[0]) + 1,
			);
			expect(postClearCalls.every((c) => c[0] === undefined)).toBe(true);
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
