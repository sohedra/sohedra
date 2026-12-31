// Select.Input: the error outside a filterable select, the search field it renders and the list it
// controls, ids that follow the Popup's and the List's, `data-highlighted` by input modality across
// openings, and the disabled root.

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { Select } from "#lib/components/select/index.js";

import { injectStyle } from "../../kit/kit-style.js";
import SelectFilterPartUnwrapped from "./fixtures/select-filter-part-unwrapped.svelte";
import SelectFilterable from "./fixtures/select-filterable.svelte";

const trigger = () => page.getByTestId("trigger");
const input = () => page.getByRole("searchbox", { name: "Filter countries" });
const option = (name: string) => page.getByRole("option", { name, exact: true });
const dialog = () => page.getByRole("dialog");

/** Moves focus to the trigger from a script: a click would open the popup. */
async function focusTrigger() {
	(trigger().element() as HTMLElement).focus();
	await expect.element(trigger()).toHaveFocus();
}

describe("Select.Input", () => {
	it("throws a descriptive error outside a FilterProvider", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(render(Select.Input)).rejects.toThrow(
				"Sohedra: <Select.Input> must be placed in a select wrapped in <Select.FilterProvider>.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	it("throws a descriptive error in the popup of a select without a FilterProvider", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(render(SelectFilterPartUnwrapped, { part: "Input" })).rejects.toThrow(
				"Sohedra: <Select.Input> must be placed in a select wrapped in <Select.FilterProvider>.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	describe("semantics", () => {
		it("renders a search field that controls the list and points at no item", async () => {
			await render(SelectFilterable, { label: null, rootProps: { defaultOpen: true } });
			await expect.element(input()).toBeInTheDocument();
			const element = input().element();
			const list = page.getByRole("listbox").element();

			expect(element.tagName).toBe("INPUT");
			expect(element.id).not.toBe("");
			expect(element).toHaveAttribute("type", "text");
			expect(element).toHaveAttribute("inputmode", "search");
			expect(element).not.toHaveAttribute("enterkeyhint");
			expect(element).toHaveAttribute("autocomplete", "off");
			expect(element).toHaveAttribute("spellcheck", "false");
			expect(element).toHaveAttribute("autocorrect", "off");
			expect(element).toHaveAttribute("autocapitalize", "none");
			expect(element).not.toHaveAttribute("aria-expanded");
			expect(list.id).not.toBe("");
			expect(list).toHaveAttribute("tabindex", "-1");
			expect(element).toHaveAttribute("aria-controls", list.id);
			expect(element).not.toHaveAttribute("aria-activedescendant");
			// With no Select.Label, the trigger names the dialog.
			expect(dialog().element()).toHaveAttribute("aria-labelledby", trigger().element().id);
		});

		it("follows the ids given to the Popup and the List", async () => {
			const screen = await render(SelectFilterable, {
				rootProps: { defaultOpen: true },
				popupProps: { id: "first-popup" },
				listProps: { id: "first-list" },
			});
			await expect.element(input()).toHaveAttribute("aria-controls", "first-list");

			await screen.rerender({
				rootProps: { defaultOpen: true },
				popupProps: { id: "second-popup" },
				listProps: { id: "second-list" },
			});

			await expect.element(dialog()).toHaveAttribute("id", "second-popup");
			await expect.element(input()).toHaveAttribute("aria-controls", "second-list");
			await expect.element(page.getByRole("listbox")).toHaveAttribute("id", "second-list");
		});

		it("goes back to generated ids once the given ones are removed", async () => {
			const screen = await render(SelectFilterable, {
				rootProps: { defaultOpen: true },
				popupProps: { id: "custom-popup" },
				listProps: { id: "custom-list" },
			});
			await expect.element(dialog()).toHaveAttribute("id", "custom-popup");

			await screen.rerender({ rootProps: { defaultOpen: true }, popupProps: {}, listProps: {} });

			await expect.element(dialog()).not.toHaveAttribute("id", "custom-popup");
			const list = page.getByRole("listbox").element();
			expect(list).not.toHaveAttribute("id", "custom-list");
			expect(dialog().element().id).not.toBe("");
			expect(input().element().getAttribute("aria-controls")).toBe(list.id);
		});
	});

	describe("data-highlighted", () => {
		it("shows while the input has focus, until the keyboard highlights an item", async () => {
			await render(SelectFilterable, { rootProps: { defaultValue: "de" } });
			await userEvent.click(trigger());
			await expect.element(input()).toHaveFocus();
			await expect
				.element(input())
				.toHaveAttribute("aria-activedescendant", option("Germany").element().id);
			await expect.element(input()).toHaveAttribute("data-highlighted");

			await userEvent.keyboard("{ArrowDown}");

			await expect.element(input()).not.toHaveAttribute("data-highlighted");
		});

		it("shows again on a pointer opening after keyboard use in the last one", async () => {
			await render(SelectFilterable, { rootProps: { defaultValue: "de" } });
			await userEvent.click(trigger());
			await expect.element(input()).toHaveFocus();
			await userEvent.keyboard("{ArrowDown}");
			await expect.element(input()).not.toHaveAttribute("data-highlighted");
			await userEvent.keyboard("{Escape}");
			await expect.element(dialog()).not.toBeInTheDocument();

			await userEvent.click(trigger());

			await expect.element(input()).toHaveFocus();
			await expect
				.element(input())
				.toHaveAttribute("aria-activedescendant", option("Germany").element().id);
			await expect.element(input()).toHaveAttribute("data-highlighted");
		});

		it("doesn't come back while the popup closes after keyboard use", async () => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
			injectStyle(
				"@keyframes input-exit { to { opacity: 0 } }" +
					' [role="dialog"][data-ending-style] { animation: input-exit 10s linear }',
			);
			await render(SelectFilterable);
			await userEvent.click(trigger());
			await expect.element(input()).toHaveFocus();
			await expect.element(input()).toHaveAttribute("data-highlighted");
			await userEvent.keyboard("{ArrowDown}");
			await expect.element(input()).not.toHaveAttribute("data-highlighted");

			await userEvent.keyboard("{Escape}");

			await expect.element(dialog()).toHaveAttribute("data-ending-style");
			// The closing popup is inert, and focus is back on the trigger.
			await expect.element(trigger()).toHaveFocus();
			const closing = document.querySelector('[role="searchbox"]');
			expect(closing).not.toHaveAttribute("data-highlighted");
		});
	});

	describe("a disabled root", () => {
		it("disables the input and the Clear button", async () => {
			await render(SelectFilterable, {
				rootProps: { defaultOpen: true, disabled: true },
				providerProps: { defaultValue: "a" },
			});

			await expect.element(input()).toBeDisabled();
			await expect.element(page.getByLabelText("Clear filter")).toBeDisabled();
		});
	});

	describe("Escape and Enter", () => {
		it("closes on Escape and returns focus to the trigger", async () => {
			await render(SelectFilterable);
			await userEvent.click(trigger());
			await expect.element(input()).toHaveFocus();

			await userEvent.keyboard("{Escape}");

			await expect.element(dialog()).not.toBeInTheDocument();
			await expect.element(trigger()).toHaveFocus();
		});

		it("chooses the highlighted option with Enter, closes, and returns focus to the trigger", async () => {
			const onValueChange = vi.fn();
			await render(SelectFilterable, { rootProps: { onValueChange } });
			await focusTrigger();
			await userEvent.keyboard("{Enter}");
			await expect.element(input()).toHaveFocus();

			await userEvent.keyboard("ger");
			await userEvent.keyboard("{ArrowDown}{Enter}");

			expect(onValueChange).toHaveBeenCalledTimes(1);
			expect(onValueChange.mock.calls[0]![0]).toBe("de");
			await expect.element(dialog()).not.toBeInTheDocument();
			await expect.element(trigger()).toHaveFocus();
			await expect.element(page.getByTestId("value")).toHaveTextContent("Germany");
		});
	});
});
