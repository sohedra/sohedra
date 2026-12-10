// Combobox.List: sets role=listbox and aria-multiselectable in multiple mode; sets aria-readonly on
// the listbox when the root is readOnly; does not set aria-readonly on the grid when the root is
// readOnly; does not set aria-readonly on the listbox by default; sets aria-readonly on the…

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { settle } from "../../kit/kit-frames.js";
import ComboboxAutocompleteTree from "./fixtures/combobox-autocomplete-tree.svelte";
import ComboboxGridRows from "./fixtures/combobox-grid-rows.svelte";
import ComboboxTree from "./fixtures/combobox-tree.svelte";

const A = [{ value: "a", text: "a" }];

describe("Combobox.List", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	it("sets role=listbox and aria-multiselectable in multiple mode", async () => {
		await render(ComboboxTree, {
			withInput: false,
			rendered: A,
			rootProps: { multiple: true, defaultOpen: true },
		});

		const list = page.getByRole("listbox").element();
		expect(list).toHaveAttribute("aria-multiselectable", "true");
	});

	it("sets aria-readonly on the listbox when the root is readOnly", async () => {
		await render(ComboboxTree, {
			withInput: false,
			rendered: A,
			rootProps: { readOnly: true, defaultOpen: true },
		});

		expect(page.getByRole("listbox").element()).toHaveAttribute("aria-readonly", "true");
	});

	it("does not set aria-readonly on the grid when the root is readOnly", async () => {
		await render(ComboboxGridRows, { rows: [["a"]], rootProps: { readOnly: true } });

		// `aria-readonly` on a grid describes cell editability, so the combobox carries the state.
		expect(page.getByRole("grid").element()).not.toHaveAttribute("aria-readonly");
		expect(page.getByTestId("input").element()).toHaveAttribute("aria-readonly", "true");
	});

	it("does not set aria-readonly on the listbox by default", async () => {
		await render(ComboboxTree, {
			withInput: false,
			rendered: A,
			rootProps: { defaultOpen: true },
		});

		expect(page.getByRole("listbox").element()).not.toHaveAttribute("aria-readonly");
	});

	it("sets aria-readonly on the Autocomplete listbox when the root is readOnly", async () => {
		await render(ComboboxAutocompleteTree, {
			withInput: false,
			rendered: ["a"],
			rootProps: { readOnly: true, defaultOpen: true },
		});

		expect(page.getByRole("listbox").element()).toHaveAttribute("aria-readonly", "true");
	});

	it("does not prevent Enter when no item is highlighted", async () => {
		await render(ComboboxTree, { rendered: A, rootProps: { defaultOpen: true } });

		const list = page.getByRole("listbox").element();
		const event = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true });
		list.dispatchEvent(event);
		await settle();
		expect(event.defaultPrevented).toBe(false);
	});

	it("selects the highlighted item with Enter", async () => {
		const onValueChange = vi.fn();
		await render(ComboboxTree, {
			rendered: A,
			rootProps: { defaultOpen: true, onValueChange },
		});

		await userEvent.click(page.getByRole("combobox").element());
		await userEvent.keyboard("{ArrowDown}");

		const list = page.getByRole("listbox").element();
		const event = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true });
		list.dispatchEvent(event);
		await settle();

		expect(onValueChange).toHaveBeenCalledWith("a", expect.anything());
	});

	it.each([{ disabled: true }, { readOnly: true }])(
		"ignores Enter when interaction is disabled: %o",
		async (rootProps) => {
			const onValueChange = vi.fn();
			await render(ComboboxTree, {
				withInput: false,
				rendered: A,
				rootProps: { defaultOpen: true, onValueChange, ...rootProps },
			});

			const list = page.getByRole("listbox").element();
			const event = new KeyboardEvent("keydown", {
				key: "Enter",
				bubbles: true,
				cancelable: true,
			});
			list.dispatchEvent(event);
			await settle();

			expect(onValueChange).not.toHaveBeenCalled();
		},
	);
});
