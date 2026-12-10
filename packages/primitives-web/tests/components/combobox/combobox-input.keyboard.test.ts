// Combobox.Input (keyboard): propagates changes during Android composition; should move focus to
// clear button when pressing Escape and popup is closed; pressing Home moves caret to start;
// pressing End moves caret to end; scrolls to the start and end when pressing Home/End on…

import { beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { userAgent } from "#lib/foundation/kernel/kernel-user-agent.js";

import { dispatch } from "../../kit/kit-events.js";
import { enterValue } from "../../kit/kit-form.js";
import { createOwner } from "../../kit/kit-owner.svelte.js";
import ComboboxFrame from "./fixtures/combobox-frame.svelte";
import ComboboxNumberInputChips from "./fixtures/combobox-number-input-chips.svelte";
import ComboboxTree from "./fixtures/combobox-tree.svelte";

const fruits = [
	{ value: "apple", text: "apple" },
	{ value: "banana", text: "banana" },
];

describe("<Combobox.Input /> on Android", () => {
	it("propagates changes during Android composition", async () => {
		const android = vi.spyOn(userAgent.os, "android", "get").mockReturnValue(true);
		onTestFinished(() => android.mockRestore());
		const onInputValueChange = vi.fn();
		await render(ComboboxTree, { withPortal: false, rootProps: { onInputValueChange } });

		const input = page.getByRole("combobox").element();
		dispatch(input, "compositionstart");
		enterValue(input, "a");

		expect(onInputValueChange).toHaveBeenCalledWith("a", expect.anything());
	});
});

describe("Combobox.Input", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("interaction behavior", () => {
		it("should move focus to clear button when pressing Escape and popup is closed", async () => {
			await render(ComboboxTree, {
				items: ["apple", "banana"],
				rendered: fruits,
				withClear: true,
				rootProps: { defaultValue: "apple" },
			});

			const input = page.getByRole("combobox").element() as HTMLInputElement;

			input.focus();
			await userEvent.keyboard("{Escape}");

			await vi.waitFor(() => {
				expect(input.value).toBe("");
			});

			await userEvent.type(input, "a");

			await vi.waitFor(() => {
				expect(page.getByRole("listbox").element()).not.toBe(null);
			});
			await userEvent.click(page.getByRole("option", { name: "apple" }).element());

			await userEvent.type(input, "a");
			await vi.waitFor(() => {
				expect(page.getByRole("listbox").element()).not.toBe(null);
			});

			await userEvent.keyboard("{Escape}");

			await vi.waitFor(() => {
				expect(input.value).toBe("apple");
			});
			expect(page.getByRole("listbox").query()).toBe(null);

			await userEvent.keyboard("{Escape}");

			await vi.waitFor(() => {
				expect(input.value).toBe("");
			});
		});

		it("pressing Home moves caret to start", async () => {
			await render(ComboboxTree, { withPortal: false });

			const input = page.getByRole("combobox").element() as HTMLInputElement;

			input.focus();
			await userEvent.type(input, "banana");
			expect(input.value).toBe("banana");

			await userEvent.keyboard("{Home}");

			expect(input.selectionStart).toBe(0);
			expect(input.selectionEnd).toBe(0);
		});

		it("pressing End moves caret to end", async () => {
			await render(ComboboxTree, { withPortal: false });

			const input = page.getByRole("combobox").element() as HTMLInputElement;

			input.focus();
			await userEvent.type(input, "apple");
			expect(input.value).toBe("apple");

			await userEvent.keyboard("{End}");

			expect(input.selectionStart).toBe(input.value.length);
			expect(input.selectionEnd).toBe(input.value.length);
		});

		it("scrolls to the start and end when pressing Home/End on overflowing input", async () => {
			await render(ComboboxTree, {
				withPortal: false,
				inputProps: { style: "width: 64px; font-size: 20px" },
			});

			const input = page.getByRole("combobox").element() as HTMLInputElement;
			input.focus();

			await userEvent.type(input, "this is a very long combobox value");

			expect(input.scrollWidth).toBeGreaterThan(input.clientWidth);

			const expectedScroll = input.scrollWidth - input.clientWidth;

			expect(expectedScroll).toBeGreaterThan(0);

			input.scrollLeft = expectedScroll;
			input.setSelectionRange(input.value.length, input.value.length);

			await userEvent.keyboard("{Home}");
			expect(input.selectionStart).toBe(0);
			expect(input.selectionEnd).toBe(0);
			expect(input.scrollLeft).toBe(0);

			await userEvent.keyboard("{End}");
			expect(input.selectionStart).toBe(input.value.length);
			expect(input.selectionEnd).toBe(input.value.length);
			expect(Math.abs(input.scrollLeft - expectedScroll)).toBeLessThanOrEqual(2);
		});

		it("preserves caret position when controlled and inserting in the middle", async () => {
			const owner = createOwner({
				inputValue: "",
				onInputValueChange: (next: string) => {
					owner.inputValue = next;
				},
			});

			await render(ComboboxTree, { withPortal: false, rootProps: owner });

			const input = page.getByRole("combobox").element() as HTMLInputElement;

			await userEvent.type(input, "abcd");
			expect(input.value).toBe("abcd");

			// Move caret left twice to position after "ab"
			await userEvent.keyboard("{ArrowLeft}{ArrowLeft}");
			expect(input.selectionStart).toBe(2);
			expect(input.selectionEnd).toBe(2);

			await userEvent.keyboard("xxx");
			expect(input.value).toBe("abxxxcd");
			expect(input.selectionStart).toBe(5);
			expect(input.selectionEnd).toBe(5);

			await userEvent.keyboard("y");
			expect(input.value).toBe("abxxxycd");
			expect(input.selectionStart).toBe(6);
			expect(input.selectionEnd).toBe(6);
		});

		it("treats a null selectionStart as the beginning of a custom input", async () => {
			await render(ComboboxNumberInputChips);

			const input = page.getByRole("combobox").element() as HTMLInputElement;
			expect(input.selectionStart).toBe(null);
			input.focus();
			await userEvent.keyboard("{ArrowLeft}");

			expect(page.getByTestId("chip").element()).toHaveFocus();
		});

		it("keeps the popup open after modified keyboard navigation", async () => {
			await render(ComboboxTree, {
				rendered: [{ value: "apple", text: "apple" }],
				rootProps: { defaultOpen: true },
			});

			const input = page.getByRole("combobox").element();
			input.focus();

			await userEvent.keyboard("{Control>}{ArrowDown}{/Control}");
			expect(page.getByRole("listbox").element()).not.toBe(null);
		});

		it("does not select an item for an IME keydown without a highlight", async () => {
			const onValueChange = vi.fn();
			await render(ComboboxTree, {
				rendered: [{ value: "apple", text: "apple" }],
				rootProps: { defaultOpen: true, onValueChange },
			});

			const input = page.getByRole("combobox").element();
			input.focus();
			dispatch(input, "keydown", { key: "Enter", keyCode: 229, which: 229 });
			expect(onValueChange).not.toHaveBeenCalled();
		});

		it("does not restore an inline highlight after the highlighted slot is removed", async () => {
			let setItems: (items: string[]) => void = () => {};
			const view = await render(ComboboxTree, {
				items: ["apple"],
				keyed: true,
				bareList: true,
				rootProps: { inline: true, open: true },
				buttons: [{ testId: "remove", label: "remove items", onclick: () => setItems([]) }],
			});
			setItems = (items) => void view.rerender({ items });

			const input = page.getByRole("combobox").element();
			input.focus();
			await userEvent.keyboard("{ArrowDown}");
			expect(input).toHaveAttribute("aria-activedescendant");

			await userEvent.click(page.getByRole("button", { name: "remove items" }).element());
			await userEvent.click(input);

			expect(input).not.toHaveAttribute("aria-activedescendant");
		});

		it("clears a closed multiple value on Escape and stops propagation", async () => {
			const onValueChange = vi.fn();
			const onOuterKeyDown = vi.fn();
			await render(ComboboxFrame, {
				onOuterKeyDown,
				tree: {
					withPortal: false,
					rootProps: { multiple: true, defaultValue: ["apple"], onValueChange },
				},
			});

			page.getByRole("combobox").element().focus();
			await userEvent.keyboard("{Escape}");

			expect(onValueChange).toHaveBeenCalledWith([], expect.anything());
			expect(onOuterKeyDown).not.toHaveBeenCalled();
		});

		it("lets Escape propagate when a closed multiple value is already empty", async () => {
			const onOuterKeyDown = vi.fn();
			await render(ComboboxFrame, {
				onOuterKeyDown,
				tree: { withPortal: false, rootProps: { multiple: true, defaultValue: [] } },
			});

			page.getByRole("combobox").element().focus();
			await userEvent.keyboard("{Escape}");

			expect(onOuterKeyDown).toHaveBeenCalled();
		});

		it("lets Escape propagate from a closed inline combobox", async () => {
			const onOuterKeyDown = vi.fn();
			await render(ComboboxFrame, {
				onOuterKeyDown,
				tree: { withPortal: false, rootProps: { inline: true, defaultValue: "apple" } },
			});

			page.getByRole("combobox").element().focus();
			await userEvent.keyboard("{Escape}");

			expect(onOuterKeyDown).toHaveBeenCalled();
		});

		it("closes on an empty composition update when input clicks do not open the popup", async () => {
			await render(ComboboxTree, {
				items: ["apple"],
				keyed: true,
				rootProps: {
					defaultOpen: true,
					defaultInputValue: "x",
					openOnInputClick: false,
					filter: null,
				},
			});

			const input = page.getByRole("combobox").element();
			dispatch(input, "compositionstart");
			enterValue(input, "");

			await vi.waitFor(() => {
				expect(page.getByRole("listbox").query()).toBe(null);
			});
		});

		it("clears the highlight on an empty composition update while staying open", async () => {
			await render(ComboboxTree, {
				items: ["apple"],
				keyed: true,
				rootProps: { defaultOpen: true, defaultInputValue: "x", filter: null },
			});

			const input = page.getByRole("combobox").element();
			input.focus();
			await userEvent.keyboard("{ArrowDown}");
			expect(input).toHaveAttribute("aria-activedescendant");

			dispatch(input, "compositionstart");
			enterValue(input, "");

			expect(page.getByRole("listbox").element()).not.toBe(null);
			expect(input).not.toHaveAttribute("aria-activedescendant");
		});

		const apple = [{ value: "apple", text: "apple" }];

		it("toggles the highlighted item with Space in multiple mode while keeping the popup open", async () => {
			const onValueChange = vi.fn();
			await render(ComboboxTree, {
				rendered: apple,
				rootProps: { multiple: true, defaultOpen: true, onValueChange },
			});
			const input = page.getByRole("combobox").element() as HTMLInputElement;
			await userEvent.click(input);
			await userEvent.keyboard("{ArrowDown}");
			const option = page.getByRole("option", { name: "apple" });
			await expect.element(option).toHaveAttribute("data-highlighted");
			await expect.element(option).not.toHaveAttribute("data-selected");
			expect(input.value).toBe("");
			expect(input).toHaveFocus();

			await userEvent.keyboard(" ");
			expect(onValueChange.mock.lastCall?.[0]).toEqual(["apple"]);
			await expect.element(option).toHaveAttribute("data-selected");
			await expect.element(option).toHaveAttribute("data-highlighted");
			await expect.element(page.getByRole("listbox")).toBeInTheDocument();
			expect(input.value).toBe("");
			expect(input).toHaveFocus();

			await userEvent.keyboard(" ");
			expect(onValueChange.mock.lastCall?.[0]).toEqual([]);
			await expect.element(option).not.toHaveAttribute("data-selected");
			await expect.element(page.getByRole("listbox")).toBeInTheDocument();
			expect(input.value).toBe("");
			expect(input).toHaveFocus();
		});

		it("ignores Space in an empty input without a highlighted item", async () => {
			const onValueChange = vi.fn();
			await render(ComboboxTree, {
				rendered: apple,
				rootProps: { defaultOpen: true, onValueChange },
			});
			const input = page.getByRole("combobox").element() as HTMLInputElement;
			await userEvent.click(input);
			await expect.element(page.getByRole("option")).not.toHaveAttribute("data-highlighted");

			await userEvent.keyboard(" ");

			expect(input.value).toBe("");
			expect(onValueChange).not.toHaveBeenCalled();
			expect(page.getByRole("listbox").element()).not.toBe(null);
		});

		it("types Space into a non-empty input with a highlighted item", async () => {
			const onValueChange = vi.fn();
			await render(ComboboxTree, {
				rendered: apple,
				rootProps: { defaultOpen: true, onValueChange },
			});
			const input = page.getByRole("combobox").element() as HTMLInputElement;
			await userEvent.click(input);
			await userEvent.keyboard("a{ArrowDown}");
			await expect.element(page.getByRole("option")).toHaveAttribute("data-highlighted");

			await userEvent.keyboard(" ");

			expect(input.value).toBe("a ");
			expect(onValueChange).not.toHaveBeenCalled();
		});
	});
});
