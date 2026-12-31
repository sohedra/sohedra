// Combobox.Chip: should render aria-disabled attribute when disabled; should prevent keyboard
// navigation when disabled; should prevent deletion when disabled; should prevent mouse
// interactions when disabled; should prevent focus when disabled; shows it is read-only…

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { createOwner } from "../../kit/kit-owner.svelte.js";
import ComboboxValueChips from "./fixtures/combobox-value-chips.svelte";
import ComboboxWrittenChips from "./fixtures/combobox-written-chips.svelte";

const twoChips = { chips: ["apple", "banana"], input: "before" as const };

describe("Combobox.Chip", () => {
	describe("prop: disabled", () => {
		it("should render aria-disabled attribute when disabled", async () => {
			await render(ComboboxWrittenChips, {
				chips: ["apple"],
				input: "none",
				rootProps: { disabled: true },
			});

			const chip = page.getByTestId("chip-apple").element();
			expect(chip).toHaveAttribute("aria-disabled", "true");
		});

		it("should prevent keyboard navigation when disabled", async () => {
			await render(ComboboxWrittenChips, {
				...twoChips,
				rootProps: { disabled: true, defaultValue: ["apple", "banana"] },
			});

			const chipApple = page.getByTestId("chip-apple").element();

			// Focus the chip manually (simulating navigation)
			chipApple.focus();
			await settle();

			// Try to navigate with arrow keys
			await userEvent.keyboard("{ArrowRight}");

			// The focus should remain on the same chip when disabled
			expect(chipApple).toHaveFocus();
		});

		it("should prevent deletion when disabled", async () => {
			const handleValueChange = vi.fn();
			await render(ComboboxWrittenChips, {
				...twoChips,
				rootProps: {
					disabled: true,
					defaultValue: ["apple", "banana"],
					onValueChange: handleValueChange,
				},
			});

			const chipApple = page.getByTestId("chip-apple").element();

			// Focus the chip manually
			chipApple.focus();
			await settle();

			// Try to delete with backspace. A real Backspace the chip ignores goes back in WebKit's
			// history, so the key is dispatched, as the original's simulated key was.
			dispatch(chipApple, new KeyboardEvent("keydown", { key: "Backspace", bubbles: true }));

			expect(handleValueChange.mock.calls.length).toBe(0);
			expect(page.getByTestId("chip-apple").element()).not.toBe(null);
		});

		it("should prevent mouse interactions when disabled", async () => {
			await render(ComboboxWrittenChips, {
				chips: ["apple"],
				input: "before",
				rootProps: { disabled: true },
			});

			const chip = page.getByTestId("chip-apple").element();
			const input = page.getByTestId("input").element();

			// Chip should not focus input on mouse down when disabled
			await userEvent.click(chip);
			expect(input).not.toHaveFocus();
		});

		it("should prevent focus when disabled", async () => {
			await render(ComboboxWrittenChips, {
				chips: ["apple"],
				input: "none",
				rootProps: { disabled: true },
			});

			const chip = page.getByTestId("chip-apple").element();
			await userEvent.click(chip);

			expect(chip).not.toHaveFocus();
		});
	});

	describe("prop: readOnly", () => {
		it("has data-readonly, and no aria-readonly its role doesn't allow, when readOnly", async () => {
			await render(ComboboxWrittenChips, {
				chips: ["apple"],
				input: "none",
				rootProps: { readOnly: true },
			});

			const chip = page.getByTestId("chip-apple").element();
			expect(chip).toHaveAttribute("data-readonly", "");
			expect(chip).not.toHaveAttribute("aria-readonly");
		});

		it("should prevent deletion when readOnly", async () => {
			const handleValueChange = vi.fn();
			await render(ComboboxWrittenChips, {
				...twoChips,
				rootProps: {
					readOnly: true,
					defaultValue: ["apple", "banana"],
					onValueChange: handleValueChange,
				},
			});

			const chipApple = page.getByTestId("chip-apple").element();

			// Focus the chip manually
			chipApple.focus();
			await settle();

			// Try to delete with backspace. A real Backspace the chip ignores goes back in WebKit's
			// history, so the key is dispatched, as the original's simulated key was.
			dispatch(chipApple, new KeyboardEvent("keydown", { key: "Backspace", bubbles: true }));

			expect(handleValueChange.mock.calls.length).toBe(0);
			expect(page.getByTestId("chip-apple").element()).not.toBe(null);
		});

		it("should prevent navigation when readOnly and also prevent deletion", async () => {
			await render(ComboboxWrittenChips, {
				...twoChips,
				rootProps: { readOnly: true, defaultValue: ["apple", "banana"] },
			});

			const chipApple = page.getByTestId("chip-apple").element();

			// Focus the first chip
			chipApple.focus();
			await settle();

			// Navigation should be blocked
			await userEvent.keyboard("{ArrowRight}");
			expect(chipApple).toHaveFocus();

			// Deletion should be blocked
			await userEvent.keyboard("{Delete}");
			expect(page.getByTestId("chip-banana").element()).not.toBe(null);
		});

		it("moves focus to the input when a chip is pressed while readOnly", async () => {
			await render(ComboboxWrittenChips, {
				chips: ["apple"],
				rootProps: { readOnly: true, defaultValue: ["apple"] },
			});

			await userEvent.click(page.getByTestId("chip-apple").element());

			expect(page.getByTestId("input").element()).toHaveFocus();
		});
	});

	describe("interaction behavior", () => {
		const openTree = {
			...twoChips,
			popupItems: ["a", "b"],
			rootProps: { defaultOpen: true, defaultValue: ["apple", "banana"] },
		};

		it("does not dismiss the popup when clicking a chip (outsidePress is blocked)", async () => {
			await render(ComboboxWrittenChips, openTree);

			expect(page.getByRole("listbox").element()).not.toBe(null);

			await userEvent.click(page.getByTestId("chip-apple").element());

			expect(page.getByRole("listbox").element()).not.toBe(null);
		});

		it("closes the popup when a chip receives focus", async () => {
			await render(ComboboxWrittenChips, openTree);

			const input = page.getByTestId("input").element();
			expect(page.getByRole("listbox").element()).not.toBe(null);

			await userEvent.click(input);
			const chipApple = page.getByTestId("chip-apple").element();
			chipApple.focus();
			await settle();

			await vi.waitFor(() => expect(page.getByRole("listbox").query()).toBe(null));
		});

		it("should handle keyboard navigation when enabled", async () => {
			await render(ComboboxWrittenChips, {
				chips: ["apple", "banana", "cherry"],
				input: "before",
				rootProps: { defaultValue: ["apple", "banana", "cherry"] },
			});

			const chipApple = page.getByTestId("chip-apple").element();
			const chipBanana = page.getByTestId("chip-banana").element();
			const chipCherry = page.getByTestId("chip-cherry").element();
			const input = page.getByTestId("input").element();

			// Focus the first chip
			chipApple.focus();
			await settle();

			// Navigate right
			await userEvent.keyboard("{ArrowRight}");
			expect(chipBanana).toHaveFocus();

			// Navigate right again
			await userEvent.keyboard("{ArrowRight}");
			expect(chipCherry).toHaveFocus();

			// Navigate right at the end should focus input
			await userEvent.keyboard("{ArrowRight}");
			expect(input).toHaveFocus();

			// Navigate left from first chip should also focus input
			chipApple.focus();
			await settle();
			await userEvent.keyboard("{ArrowLeft}");
			expect(input).toHaveFocus();
		});

		it("returns focus to the input for activation, vertical navigation, and text entry", async () => {
			await render(ComboboxWrittenChips, {
				chips: ["apple"],
				input: "before",
				popupItems: ["banana"],
				rootProps: { defaultValue: ["apple"] },
			});

			const chip = page.getByTestId("chip-apple").element();
			const input = page.getByTestId("input").element();

			chip.focus();
			await settle();
			await userEvent.keyboard("{Enter}");
			expect(input).toHaveFocus();

			chip.focus();
			await settle();
			await userEvent.keyboard(" ");
			expect(input).toHaveFocus();

			chip.focus();
			await settle();
			await userEvent.keyboard("{ArrowDown}");
			expect(input).toHaveFocus();
			expect(page.getByRole("listbox").element()).not.toBe(null);

			await userEvent.keyboard("{Escape}");
			chip.focus();
			await settle();
			await userEvent.keyboard("{ArrowUp}");
			expect(input).toHaveFocus();
			expect(page.getByRole("listbox").element()).not.toBe(null);

			await userEvent.keyboard("{Escape}");
			chip.focus();
			await settle();
			await userEvent.keyboard("a");
			expect(input).toHaveFocus();
		});

		it.each(["ArrowDown", "ArrowUp"])(
			"focuses a conditional input when reopening from a chip with %s",
			async (key) => {
				const owner = createOwner({
					defaultValue: ["apple"],
					open: true,
					onOpenChange: (open: boolean) => {
						owner.open = open;
					},
				});

				await render(ComboboxWrittenChips, {
					chips: ["apple"],
					inputWhenOpen: true,
					popupItems: ["banana"],
					rootProps: owner,
				});
				const chip = page.getByTestId("chip-apple").element();

				await userEvent.click(page.getByRole("combobox").element());
				await userEvent.keyboard("{ArrowLeft}");

				await vi.waitFor(() => expect(page.getByRole("combobox").query()).toBe(null));
				expect(chip).toHaveFocus();

				await userEvent.keyboard(`{${key}}`);

				expect(page.getByRole("combobox").element()).toHaveFocus();
			},
		);

		it("leaves focus on a chip for modified printable keys", async () => {
			await render(ComboboxWrittenChips, {
				chips: ["apple"],
				input: "before",
				rootProps: { defaultValue: ["apple"] },
			});

			const chip = page.getByTestId("chip-apple").element();

			chip.focus();
			await settle();
			await userEvent.keyboard("{Control>}a{/Control}");
			expect(chip).toHaveFocus();

			await userEvent.keyboard("{Meta>}a{/Meta}");
			expect(chip).toHaveFocus();

			await userEvent.keyboard("{Alt>}a{/Alt}");
			expect(chip).toHaveFocus();
		});

		it("handles Delete as a chip removal key", async () => {
			const handleValueChange = vi.fn();
			await render(ComboboxWrittenChips, {
				...twoChips,
				rootProps: { defaultValue: ["apple", "banana"], onValueChange: handleValueChange },
			});

			page.getByTestId("chip-apple").element().focus();
			await settle();
			await userEvent.keyboard("{Delete}");

			expect(handleValueChange).toHaveBeenCalledWith(["banana"], expect.anything());
		});

		it("focuses the next chip after removing a chip rendered from the value", async () => {
			await render(ComboboxValueChips, {
				rootProps: { defaultValue: ["apple", "banana", "cherry"] },
			});

			page.getByTestId("banana").element().focus();
			await settle();
			await userEvent.keyboard("{Delete}");

			expect(page.getByTestId("cherry").element()).toHaveFocus();
		});

		it("mirrors chip keyboard navigation in RTL mode", async () => {
			await render(ComboboxWrittenChips, {
				chips: ["apple", "banana"],
				rtl: true,
				rootProps: { defaultValue: ["apple", "banana"] },
			});

			const chipApple = page.getByTestId("chip-apple").element();
			const chipBanana = page.getByTestId("chip-banana").element();
			const input = page.getByTestId("input").element() as HTMLInputElement;

			input.focus();
			input.setSelectionRange(0, 0);
			await settle();

			await userEvent.keyboard("{ArrowRight}");
			expect(chipBanana).toHaveFocus();

			await userEvent.keyboard("{ArrowRight}");
			expect(chipApple).toHaveFocus();

			await userEvent.keyboard("{ArrowRight}");
			expect(input).toHaveFocus();

			chipApple.focus();
			await settle();

			await userEvent.keyboard("{ArrowLeft}");
			expect(chipBanana).toHaveFocus();

			await userEvent.keyboard("{ArrowLeft}");
			expect(input).toHaveFocus();
		});

		it("should navigate through only rendered chips", async () => {
			await render(ComboboxValueChips, {
				shown: 2,
				rootProps: { defaultValue: ["apple", "banana", "cherry"] },
			});

			const chipBanana = page.getByTestId("banana").element();
			const input = page.getByTestId("input").element() as HTMLInputElement;

			input.focus();
			input.setSelectionRange(0, 0);
			await settle();

			await userEvent.keyboard("{ArrowLeft}");
			expect(chipBanana).toHaveFocus();

			await userEvent.keyboard("{ArrowRight}");
			expect(input).toHaveFocus();

			chipBanana.focus();
			await settle();

			await userEvent.keyboard("{ArrowRight}");
			expect(input).toHaveFocus();
		});

		it("should handle deletion when enabled", async () => {
			const handleValueChange = vi.fn();
			await render(ComboboxWrittenChips, {
				...twoChips,
				rootProps: { defaultValue: ["apple", "banana"], onValueChange: handleValueChange },
			});

			const chipApple = page.getByTestId("chip-apple").element();

			// Focus the chip and delete it
			chipApple.focus();
			await settle();
			await userEvent.keyboard("{Backspace}");

			expect(handleValueChange.mock.calls.length).toBe(1);
			expect(handleValueChange.mock.calls[0]![0]).toEqual(["banana"]);
		});

		it("should focus input on mouse down when enabled", async () => {
			await render(ComboboxWrittenChips, { chips: ["apple"], input: "before" });

			const chip = page.getByTestId("chip-apple").element();
			const input = page.getByTestId("input").element();

			await userEvent.click(chip);
			expect(input).toHaveFocus();
		});
	});
});
