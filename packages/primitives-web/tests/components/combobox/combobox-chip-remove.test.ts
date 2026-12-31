// Combobox.ChipRemove: throws a descriptive error when rendered outside <Combobox.Chip>; should
// render disabled attribute when disabled; should not remove chip when disabled; should not remove
// chip when readOnly; should be focusable but not functional when readOnly; should remove chip on…

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import ComboboxMissingContext from "./fixtures/combobox-missing-context.svelte";
import ComboboxWrittenChips from "./fixtures/combobox-written-chips.svelte";

const twoChips = { chips: ["apple", "banana"], withRemove: true, input: "before" as const };

describe("Combobox.ChipRemove", () => {
	it("throws a descriptive error when rendered outside <Combobox.Chip>", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(render(ComboboxMissingContext, { part: "chip-remove" })).rejects.toThrow(
				"Sohedra: <Combobox.ChipRemove> must be placed within <Combobox.Chip>.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	describe("prop: disabled", () => {
		it("should render disabled attribute when disabled", async () => {
			await render(ComboboxWrittenChips, {
				chips: ["apple"],
				withRemove: true,
				input: "none",
				rootProps: { disabled: true },
			});

			const remove = page.getByTestId("remove-apple").element();
			expect(remove).toHaveAttribute("aria-disabled", "true");
		});

		it("should not remove chip when disabled", async () => {
			const handleValueChange = vi.fn();
			await render(ComboboxWrittenChips, {
				...twoChips,
				rootProps: {
					disabled: true,
					defaultValue: ["apple", "banana"],
					onValueChange: handleValueChange,
				},
			});

			const removeApple = page.getByTestId("remove-apple").element();

			await userEvent.click(removeApple, { force: true });

			expect(handleValueChange.mock.calls.length).toBe(0);
			expect(page.getByTestId("chip-apple").element()).not.toBe(null);
		});
	});

	describe("prop: readOnly", () => {
		it("should not remove chip when readOnly", async () => {
			const handleValueChange = vi.fn();
			await render(ComboboxWrittenChips, {
				...twoChips,
				rootProps: {
					readOnly: true,
					defaultValue: ["apple", "banana"],
					onValueChange: handleValueChange,
				},
			});

			const removeApple = page.getByTestId("remove-apple").element();

			await userEvent.click(removeApple, { force: true });

			expect(handleValueChange.mock.calls.length).toBe(0);
			expect(page.getByTestId("chip-apple").element()).not.toBe(null);
		});

		it("should be focusable but not functional when readOnly", async () => {
			await render(ComboboxWrittenChips, {
				chips: ["apple"],
				withRemove: true,
				input: "none",
				rootProps: { readOnly: true },
			});

			const remove = page.getByTestId("remove-apple").element();

			// Should be focusable
			remove.focus();
			await settle();
			expect(remove).toHaveFocus();

			// But should not trigger action
			await userEvent.keyboard("{Enter}");
			expect(page.getByTestId("remove-apple").element()).not.toBe(null);
		});
	});

	describe("interaction behavior", () => {
		it("should remove chip on click when enabled", async () => {
			const handleValueChange = vi.fn();
			await render(ComboboxWrittenChips, {
				...twoChips,
				rootProps: { defaultValue: ["apple", "banana"], onValueChange: handleValueChange },
			});

			const removeApple = page.getByTestId("remove-apple").element();

			await userEvent.click(removeApple);

			expect(handleValueChange.mock.calls.length).toBe(1);
			expect(handleValueChange.mock.calls[0]![0]).toEqual(["banana"]);
		});

		it("should focus input after removing chip", async () => {
			await render(ComboboxWrittenChips, {
				chips: ["apple"],
				withRemove: true,
				input: "before",
				rootProps: { defaultValue: ["apple"] },
			});

			const remove = page.getByTestId("remove-apple").element();
			const input = page.getByTestId("input").element();

			await userEvent.click(remove);

			expect(input).toHaveFocus();
		});

		it("should keep the popup open while removing a chip", async () => {
			await render(ComboboxWrittenChips, {
				chips: ["apple"],
				withRemove: true,
				input: "before",
				withTrigger: true,
				popupItems: ["apple", "banana"],
				rootProps: { items: ["apple", "banana"], defaultValue: ["apple"] },
			});

			await userEvent.click(page.getByRole("button", { name: "Open" }).element());
			await vi.waitFor(() => page.getByRole("listbox").element());

			await userEvent.click(page.getByTestId("remove-apple").element());

			await vi.waitFor(() => page.getByRole("listbox").element());
			expect(page.getByTestId("input").element()).toHaveFocus();
		});

		it("keeps a popup input focused when removing a chip rendered outside the popup", async () => {
			await render(ComboboxWrittenChips, {
				fromValue: true,
				withRemove: true,
				input: "popup",
				withTrigger: true,
				popupItems: ["apple", "banana"],
				keyed: true,
				rootProps: { items: ["apple", "banana"], defaultValue: ["apple"] },
			});

			await userEvent.click(page.getByRole("combobox").element());
			const input = await vi.waitFor(() => page.getByTestId("input").element());
			await vi.waitFor(() => expect(input).toHaveFocus());

			await userEvent.click(page.getByTestId("remove-apple").element());

			expect(page.getByTestId("remove-apple").query()).toBe(null);
			expect(page.getByRole("dialog").element()).not.toBe(null);
			expect(input).toHaveFocus();
			expect(page.getByRole("option", { name: "apple" }).element()).toHaveAttribute(
				"aria-selected",
				"false",
			);
		});

		it("should prevent event propagation", async () => {
			const handleChipClick = vi.fn();
			const handleRemoveClick = vi.fn();
			await render(ComboboxWrittenChips, {
				chips: ["apple"],
				withRemove: true,
				input: "before",
				chipProps: { onclick: handleChipClick },
				removeProps: { onclick: handleRemoveClick },
				rootProps: { defaultValue: ["apple"] },
			});

			const remove = page.getByTestId("remove-apple").element();

			await userEvent.click(remove);

			// Remove click should happen but not propagate to chip
			expect(handleRemoveClick.mock.calls.length).toBe(1);
			expect(handleChipClick.mock.calls.length).toBe(0);
		});

		it("allows click and keyboard events to propagate when requested", async () => {
			const handleChipClick = vi.fn();
			const handleChipKeyDown = vi.fn();
			const allowPropagation = (
				_value: string[],
				eventDetails: { allowPropagation: () => void },
			) => {
				eventDetails.allowPropagation();
			};
			await render(ComboboxWrittenChips, {
				chips: ["apple"],
				withRemove: true,
				input: "before",
				chipProps: { onclick: handleChipClick, onkeydown: handleChipKeyDown },
				rootProps: { defaultValue: ["apple"], onValueChange: allowPropagation },
			});

			const remove = page.getByTestId("remove-apple").element();
			await userEvent.click(remove);
			expect(handleChipClick).toHaveBeenCalledTimes(1);

			remove.focus();
			await settle();
			await userEvent.keyboard("{Enter}");
			expect(handleChipKeyDown).toHaveBeenCalled();
		});

		it.each([{ disabled: true }, { readOnly: true }])(
			"ignores click and keyboard activation on a non-native button: %o",
			async (rootProps) => {
				const handleValueChange = vi.fn();
				await render(ComboboxWrittenChips, {
					chips: ["apple"],
					withRemove: true,
					removeAsDiv: true,
					input: "none",
					rootProps: { defaultValue: ["apple"], onValueChange: handleValueChange, ...rootProps },
				});

				const remove = page.getByTestId("remove-apple").element();
				remove.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
				remove.dispatchEvent(
					new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }),
				);
				await settle();

				expect(handleValueChange).not.toHaveBeenCalled();
			},
		);

		it("removes a chip with Space but ignores unrelated keys", async () => {
			const handleValueChange = vi.fn();
			await render(ComboboxWrittenChips, {
				...twoChips,
				input: "none",
				rootProps: { defaultValue: ["apple", "banana"], onValueChange: handleValueChange },
			});

			const remove = page.getByTestId("remove-apple").element();
			remove.focus();
			dispatch(remove, "keydown", { key: "ArrowDown" });
			expect(handleValueChange).not.toHaveBeenCalled();

			dispatch(remove, "keydown", { key: " " });
			expect(handleValueChange).toHaveBeenCalledWith(["banana"], expect.anything());
		});

		it("keeps a different active item highlighted when removing a chip", async () => {
			await render(ComboboxWrittenChips, {
				...twoChips,
				popupItems: ["apple", "banana"],
				rootProps: { defaultOpen: true, defaultValue: ["apple", "banana"] },
			});

			await userEvent.hover(page.getByRole("option", { name: "apple" }).element());

			dispatch(page.getByRole("option", { name: "apple" }).element(), "mousemove", {
				movementX: 1,
				movementY: 1,
			});
			dispatch(page.getByTestId("remove-banana").element(), "click");

			expect(page.getByRole("option", { name: "apple" }).element()).toHaveAttribute(
				"data-highlighted",
			);
		});

		it("removes a filtered-out chip without clearing the visible highlight", async () => {
			await render(ComboboxWrittenChips, {
				...twoChips,
				popupItems: ["banana"],
				rootProps: { defaultOpen: true, defaultValue: ["apple", "banana"], items: ["banana"] },
			});

			await userEvent.hover(page.getByRole("option", { name: "banana" }).element());

			dispatch(page.getByRole("option", { name: "banana" }).element(), "mousemove", {
				movementX: 1,
				movementY: 1,
			});
			dispatch(page.getByTestId("remove-apple").element(), "click");

			expect(page.getByRole("option", { name: "banana" }).element()).toHaveAttribute(
				"data-highlighted",
			);
		});

		it("records pointer-origin removal when clearing the highlighted item", async () => {
			await render(ComboboxWrittenChips, {
				chips: ["apple"],
				withRemove: true,
				input: "none",
				popupItems: ["apple"],
				rootProps: { defaultOpen: true, defaultValue: ["apple"] },
			});

			dispatch(page.getByRole("option", { name: "apple" }).element(), "pointermove");
			await userEvent.click(page.getByTestId("remove-apple").element());

			expect(page.getByRole("option", { name: "apple" }).element()).not.toHaveAttribute(
				"data-highlighted",
			);
		});

		it("should handle keyboard activation", async () => {
			const handleValueChange = vi.fn();
			await render(ComboboxWrittenChips, {
				...twoChips,
				rootProps: { defaultValue: ["apple", "banana"], onValueChange: handleValueChange },
			});

			const remove = page.getByTestId("remove-apple").element();

			remove.focus();
			await settle();
			await userEvent.keyboard("{Enter}");

			expect(handleValueChange.mock.calls.length).toBe(1);
			expect(handleValueChange.mock.calls[0]![0]).toEqual(["banana"]);
		});

		it("should have proper tab index", async () => {
			await render(ComboboxWrittenChips, { chips: ["apple"], withRemove: true, input: "none" });

			const remove = page.getByTestId("remove-apple").element();
			expect(remove).toHaveAttribute("tabindex", "-1");
		});
	});
});
