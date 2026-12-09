// Combobox.Chips (keyboard): should handle multiple selection with chips when disabled; should
// handle multiple selection with chips when readOnly; clears the chip highlight when focus returns
// to the input; removes the last chip after clicking from a chip back to the input; removes the…

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { focusVisibly } from "../../kit/kit-keyboard.js";
import ComboboxStaticChips from "./fixtures/combobox-static-chips.svelte";
import ComboboxValueChips from "./fixtures/combobox-value-chips.svelte";
import ComboboxWrittenChips from "./fixtures/combobox-written-chips.svelte";

describe("Combobox.Input", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("interaction behavior", () => {
		// The tree has one chip (apple); static-chips.svelte writes out two.
		it("should handle multiple selection with chips when disabled", async () => {
			await render(ComboboxStaticChips, { rootProps: { disabled: true } });

			const input = page.getByTestId("input").element();
			const chip = page.getByTestId("chip-a").element();
			const remove = page.getByTestId("remove-a").element();

			expect(input).toHaveAttribute("disabled");
			expect(chip).toHaveAttribute("aria-disabled", "true");
			expect(remove).toHaveAttribute("aria-disabled", "true");

			// A real Backspace the disabled input can't take goes back in WebKit's history, so the key
			// is dispatched, as the original's simulated key was.
			dispatch(input, new KeyboardEvent("keydown", { key: "Backspace", bubbles: true }));
			expect(page.getByTestId("chip-a").element()).not.toBe(null);
		});

		it("should handle multiple selection with chips when readOnly", async () => {
			const handleValueChange = vi.fn();
			await render(ComboboxValueChips, {
				rootProps: {
					readOnly: true,
					defaultValue: ["apple", "banana"],
					onValueChange: handleValueChange,
				},
			});

			const input = page.getByTestId("input").element();

			expect(input).toHaveAttribute("aria-readonly", "true");

			await userEvent.click(input);
			// A real Backspace in a read-only input goes back in WebKit's history: it is dispatched.
			dispatch(input, new KeyboardEvent("keydown", { key: "Backspace", bubbles: true }));

			expect(handleValueChange).not.toHaveBeenCalled();
			expect(page.getByText("banana", { exact: true }).element()).not.toBe(null);
		});

		it("clears the chip highlight when focus returns to the input", async () => {
			await render(ComboboxWrittenChips, {
				chips: ["apple", "banana", "cherry"],
				rootProps: { defaultValue: ["apple", "banana", "cherry"] },
			});

			const input = page.getByTestId("input").element();

			input.focus();
			await settle();
			await userEvent.keyboard("{ArrowLeft}{ArrowLeft}");
			expect(page.getByTestId("chip-banana").element()).toHaveFocus();

			input.focus();
			await settle();
			await userEvent.keyboard("{ArrowLeft}");
			expect(page.getByTestId("chip-cherry").element()).toHaveFocus();
		});

		it("removes the last chip after clicking from a chip back to the input", async () => {
			const handleValueChange = vi.fn();
			await render(ComboboxWrittenChips, {
				chips: ["apple", "banana", "cherry"],
				rootProps: {
					openOnInputClick: false,
					defaultValue: ["apple", "banana", "cherry"],
					onValueChange: handleValueChange,
				},
			});

			const input = page.getByTestId("input").element();

			await userEvent.click(input);
			await userEvent.keyboard("{ArrowLeft}");
			expect(page.getByTestId("chip-cherry").element()).toHaveFocus();

			await userEvent.click(input);
			expect(input).toHaveFocus();

			await userEvent.keyboard("{Backspace}");

			expect(handleValueChange.mock.calls.length).toBe(1);
			expect(handleValueChange.mock.calls[0][0]).toEqual(["apple", "banana"]);
		});

		it("removes the last chip after leaving a chip and tabbing back to the input", async () => {
			const handleValueChange = vi.fn();
			await render(ComboboxWrittenChips, {
				chips: ["apple", "banana", "cherry"],
				withOutside: true,
				rootProps: {
					defaultValue: ["apple", "banana", "cherry"],
					onValueChange: handleValueChange,
				},
			});

			const input = page.getByTestId("input").element();
			const outside = page.getByTestId("outside").element();

			await userEvent.click(outside);
			await userEvent.tab();
			await userEvent.keyboard("{ArrowLeft}");
			expect(page.getByTestId("chip-cherry").element()).toHaveFocus();

			await userEvent.click(outside);
			// A real click in WebKit leaves the clicked button unfocused: a script focuses it.
			focusVisibly(outside);
			expect(outside).toHaveFocus();

			await userEvent.tab();
			expect(input).toHaveFocus();

			await userEvent.keyboard("{Backspace}");

			expect(handleValueChange.mock.calls.length).toBe(1);
			expect(handleValueChange.mock.calls[0][0]).toEqual(["apple", "banana"]);
		});

		it("keeps focus on the input when navigating toward chips but none are rendered", async () => {
			await render(ComboboxWrittenChips, {
				chips: [],
				rootProps: { defaultValue: ["apple"] },
			});

			const input = page.getByRole("combobox").element() as HTMLInputElement;
			input.focus();
			input.setSelectionRange(0, 0);
			await userEvent.keyboard("{ArrowLeft}");

			expect(input).toHaveFocus();
		});

		it("removes the last rendered chip when pressing Backspace in an empty input", async () => {
			const handleValueChange = vi.fn();
			await render(ComboboxValueChips, {
				shown: 2,
				rootProps: {
					defaultValue: ["apple", "banana", "cherry"],
					onValueChange: handleValueChange,
				},
			});

			const input = page.getByTestId("input").element();

			await userEvent.click(input);
			await userEvent.keyboard("{Backspace}");

			expect(handleValueChange.mock.calls.length).toBe(1);
			expect(handleValueChange.mock.calls[0][0]).toEqual(["apple", "cherry"]);
		});

		it("removes the last chip after tabbing from a chip back to the input", async () => {
			const handleValueChange = vi.fn();
			await render(ComboboxValueChips, {
				rootProps: {
					open: false,
					defaultValue: ["apple", "banana", "cherry"],
					onValueChange: handleValueChange,
				},
			});

			const input = page.getByTestId("input").element();

			await userEvent.click(input);
			await userEvent.keyboard("{ArrowLeft}");
			expect(page.getByTestId("cherry").element()).toHaveFocus();

			await userEvent.tab();
			expect(input).toHaveFocus();

			await userEvent.keyboard("{Backspace}");

			expect(handleValueChange.mock.calls.length).toBe(1);
			expect(handleValueChange.mock.calls[0][0]).toEqual(["apple", "banana"]);
		});

		it("focuses the last chip with ArrowLeft after tabbing from a chip back to the input", async () => {
			await render(ComboboxValueChips, {
				rootProps: { open: false, defaultValue: ["apple", "banana", "cherry"] },
			});

			const input = page.getByTestId("input").element();
			const lastChip = page.getByTestId("cherry").element();

			await userEvent.click(input);
			await userEvent.keyboard("{ArrowLeft}");
			expect(lastChip).toHaveFocus();

			await userEvent.tab();
			expect(input).toHaveFocus();

			await userEvent.keyboard("{ArrowLeft}");
			expect(lastChip).toHaveFocus();
		});

		it("removes the last selected value when no chips are rendered", async () => {
			const handleValueChange = vi.fn();
			await render(ComboboxValueChips, {
				summary: true,
				rootProps: { defaultValue: ["apple", "banana"], onValueChange: handleValueChange },
			});

			const input = page.getByTestId("input").element();

			await userEvent.click(input);
			await userEvent.keyboard("{Backspace}");

			expect(handleValueChange.mock.calls.length).toBe(1);
			expect(handleValueChange.mock.calls[0][0]).toEqual(["apple"]);
		});
	});
});
