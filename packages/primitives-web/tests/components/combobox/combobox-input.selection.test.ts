// Combobox.Input (selection): clears selected value when input text is cleared (single selection);
// updates derived input when controlled value changes externally; does not force-mount the list
// when controlled value changes externally (strict: false); does not force-mount the list when…

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type { ComboboxRootChangeEventDetails } from "#lib/components/combobox/combobox-types.js";

import { inputByValue } from "../../kit/kit-form.js";
import { createOwner } from "../../kit/kit-owner.svelte.js";
import ComboboxTree from "./fixtures/combobox-tree.svelte";
import ComboboxTwoOwnedRoots from "./fixtures/combobox-two-owned-roots.svelte";

type Country = { country: string; code: string };

const countries: Country[] = [
	{ country: "United States", code: "US" },
	{ country: "Canada", code: "CA" },
	{ country: "Australia", code: "AU" },
];

const countryLabel = (item: unknown) => (item as Country).country;

const countryProps = {
	itemToStringLabel: (item: Country) => item.country,
	itemToStringValue: (item: Country) => item.code,
};

describe("Combobox.Input", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("interaction behavior", () => {
		it("clears selected value when input text is cleared (single selection)", async () => {
			await render(ComboboxTree, {
				items: ["apple", "banana"],
				rootProps: { defaultValue: "apple" },
			});

			const input = page.getByRole("combobox").element() as HTMLInputElement;

			expect(input.value).toBe("apple");

			await userEvent.clear(input);

			expect(input.value).toBe("");

			await userEvent.type(input, "a");
			await vi.waitFor(() => expect(page.getByRole("listbox").element()).not.toBe(null));

			const options = page.getByRole("option").elements();
			options.forEach((opt) => {
				expect(opt).not.toHaveAttribute("aria-selected", "true");
			});
		});
	});
});

describe("Combobox.Root", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("input value synchronization", () => {
		it("updates derived input when controlled value changes externally", async () => {
			const items = [
				{ value: "apple", label: "Apple" },
				{ value: "banana", label: "Banana" },
			];

			const view = await render(ComboboxTree, {
				items,
				withPortal: false,
				rootProps: { value: items[0] },
			});

			const input = page.getByRole("combobox").element() as HTMLInputElement;
			expect(input).toHaveValue("Apple");

			await view.rerender({ rootProps: { value: items[1] } });

			expect(input).toHaveValue("Banana");
		});

		it("does not force-mount the list when controlled value changes externally (strict: false)", async () => {
			await render(ComboboxTwoOwnedRoots, {});

			expect(page.getByRole("listbox", { includeHidden: true }).elements()).toHaveLength(0);

			await userEvent.click(page.getByRole("button", { name: "Set" }).element());

			expect(page.getByRole("listbox", { includeHidden: true }).elements()).toHaveLength(0);
			expect(page.getByTestId("items-input").element()).toHaveValue("Banana");
			expect(page.getByTestId("plain-input").element()).toHaveValue("Banana");
		});

		// React StrictMode's double render has no Svelte counterpart.
		// oxlint-disable-next-line vitest/no-disabled-tests -- the skipped case records a deliberate difference
		it.skip("does not force-mount the list when controlled value changes externally (strict: true)", () => {});

		it("re-derives input when items array changes", async () => {
			const initialItems = [
				{ value: "a", label: "Apple" },
				{ value: "b", label: "Banana" },
			];

			const view = await render(ComboboxTree, {
				items: initialItems,
				withPortal: false,
				rootProps: { value: initialItems[0] },
			});

			const input = page.getByRole("combobox").element() as HTMLInputElement;
			expect(input).toHaveValue("Apple");

			const nextItems = [
				{ value: "a", label: "Apricot" },
				{ value: "b", label: "Banana" },
				{ value: "c", label: "Cherry" },
			];

			await view.rerender({ items: nextItems, rootProps: { value: nextItems[0] } });
			expect(input).toHaveValue("Apricot");

			const sameLengthDifferentItems = [
				{ value: "a", label: "Ambrosia" },
				{ value: "b", label: "Blue Java" },
				{ value: "c", label: "Clementine" },
			];

			await view.rerender({
				items: sameLengthDifferentItems,
				rootProps: { value: sameLengthDifferentItems[0] },
			});
			expect(input).toHaveValue("Ambrosia");
		});

		it("restores the selected label after a one-step clear and items reload", async () => {
			const itemToStringLabel = (item: string) => (item === "apple" ? "Apple" : item);
			const view = await render(ComboboxTree, {
				items: ["apple"],
				withPortal: false,
				rootProps: { value: "apple", itemToStringLabel },
			});

			const input = page.getByRole("combobox").element() as HTMLInputElement;
			expect(input).toHaveValue("Apple");

			await userEvent.clear(input);
			expect(input).toHaveValue("");

			await view.rerender({ items: ["apple"] });

			expect(input).toHaveValue("Apple");
		});

		it("reports a single input value change when the controlled value changes", async () => {
			const onInputValueChange = vi.fn();
			const items = [
				{ value: "a", label: "Apple" },
				{ value: "b", label: "Banana" },
				{ value: "c", label: "Cherry" },
			];

			const view = await render(ComboboxTree, {
				items,
				withPortal: false,
				rootProps: { value: items[0], onInputValueChange },
			});

			const input = page.getByRole("combobox").element() as HTMLInputElement;

			await view.rerender({ rootProps: { value: items[1], onInputValueChange } });

			expect(input).toHaveValue("Banana");
			expect(onInputValueChange).toHaveBeenCalledTimes(1);

			await view.rerender({ rootProps: { value: items[2], onInputValueChange } });

			expect(input).toHaveValue("Cherry");
			expect(onInputValueChange).toHaveBeenCalledTimes(2);

			await view.rerender({ rootProps: { value: items[0], onInputValueChange } });

			expect(input).toHaveValue("Apple");
			expect(onInputValueChange).toHaveBeenCalledTimes(3);
		});

		it("syncs again after a canceled sync to the same label", async () => {
			let cancelSync = false;
			const onInputValueChange = (_: string, eventDetails: ComboboxRootChangeEventDetails) => {
				if (cancelSync && eventDetails.reason === "none") {
					eventDetails.cancel();
				}
			};
			const app = (value: string) => ({ rootProps: { value, onInputValueChange } });

			const view = await render(ComboboxTree, {
				items: ["One", "Two"],
				withPortal: false,
				...app("One"),
			});
			const input = page.getByRole("combobox").element() as HTMLInputElement;

			expect(input).toHaveValue("One");

			cancelSync = true;
			await view.rerender(app("Two"));

			expect(input).toHaveValue("One");

			// The input already matches this label, so nothing is written and nothing observes a change.
			cancelSync = false;
			await view.rerender(app("One"));

			expect(input).toHaveValue("One");

			await view.rerender(app("Two"));

			expect(input).toHaveValue("Two");
		});

		it("reports a single input value change when the selection is remapped", async () => {
			const onInputValueChange = vi.fn();
			const owner = createOwner({
				value: "Apple",
				onValueChange: (next: string | null) => {
					owner.value = next === "Banana" ? "Cherry" : (next ?? "");
				},
				onInputValueChange,
				defaultOpen: true,
			});

			await render(ComboboxTree, {
				items: ["Apple", "Banana", "Cherry"],
				bareList: true,
				rootProps: owner,
			});

			await userEvent.click(page.getByRole("option", { name: "Banana" }).element());

			expect(page.getByRole("combobox").element() as HTMLInputElement).toHaveValue("Cherry");
			expect(
				onInputValueChange.mock.calls.map(([next, details]) => [next, details.reason]),
			).toEqual([
				["Banana", "item-press"],
				["Cherry", "none"],
			]);
		});

		it("re-syncs the input when the resolved label of an unchanged value changes", async () => {
			const app = (itemToStringLabel: (value: string) => string) => ({
				rootProps: { value: "b", itemToStringLabel },
			});
			const view = await render(ComboboxTree, {
				items: ["a", "b"],
				withPortal: false,
				...app((value) => value),
			});
			const input = page.getByRole("combobox").element() as HTMLInputElement;

			expect(input).toHaveValue("b");

			await view.rerender(app((value) => (value === "b" ? "Banana" : value)));

			expect(input).toHaveValue("Banana");
		});

		it("restores derived input after items load asynchronously", async () => {
			const view = await render(ComboboxTree, {
				items: [],
				withPortal: false,
				rootProps: { value: "banana" },
			});

			const input = page.getByRole("combobox").element() as HTMLInputElement;
			expect(input).toHaveValue("banana");

			await view.rerender({ items: ["apple", "banana", "bread"] });

			expect(input).toHaveValue("banana");

			await view.rerender({ items: ["banana"] });

			expect(input).toHaveValue("banana");
		});
	});

	describe("prop: itemToStringLabel", () => {
		it("uses itemToStringLabel for input value synchronization", async () => {
			await render(ComboboxTree, {
				items: countries,
				label: countryLabel,
				rootProps: { ...countryProps, defaultOpen: true },
			});

			const input = page.getByRole("combobox").element();
			await userEvent.click(page.getByText("Canada", { exact: true }).element());
			expect(input).toHaveValue("Canada");
		});

		it("shows the label for a controlled object value not in items", async () => {
			await render(ComboboxTree, {
				items: countries,
				withPortal: false,
				rootProps: { ...countryProps, value: { country: "Japan", code: "JP" } },
			});

			const input = page.getByRole("combobox").element();
			expect(input).toHaveValue("Japan");
		});
	});

	describe("prop: itemToStringValue", () => {
		it("uses itemToStringValue for form submission", async () => {
			await render(ComboboxTree, {
				items: countries,
				label: countryLabel,
				rootProps: { ...countryProps, name: "country", defaultValue: countries[0] },
			});

			const hiddenInput = inputByValue("US"); // input[name="country"]
			expect(hiddenInput.tagName).toBe("INPUT");
			expect(hiddenInput).toHaveAttribute("name", "country");
		});

		it("uses itemToStringValue for multiple selection form submission", async () => {
			const values = [countries[0], countries[1]];
			await render(ComboboxTree, {
				items: countries,
				label: countryLabel,
				rootProps: { ...countryProps, name: "countries", multiple: true, defaultValue: values },
			});

			values.forEach((value) => {
				const input = inputByValue(value.code);
				expect(input.tagName).toBe("INPUT");
				expect(input).toHaveAttribute("name", "countries");
			});
		});
	});

	describe("initial input value derivation", () => {
		it("derives input from defaultValue on first mount when unspecified", async () => {
			await render(ComboboxTree, { withPortal: false, rootProps: { defaultValue: "apple" } });

			expect(page.getByRole("combobox").element()).toHaveValue("apple");
		});

		it("derives input from defaultValue on first mount with items prop", async () => {
			const items = [{ value: "apple", label: "Apple" }];
			await render(ComboboxTree, {
				items,
				withPortal: false,
				rootProps: { defaultValue: items[0] },
			});

			expect(page.getByRole("combobox").element()).toHaveValue("Apple");
		});

		it("derives input from controlled value on first mount when unspecified", async () => {
			await render(ComboboxTree, { withPortal: false, rootProps: { value: "banana" } });

			expect(page.getByRole("combobox").element()).toHaveValue("banana");
		});

		it("defaultInputValue overrides derivation when provided", async () => {
			await render(ComboboxTree, {
				withPortal: false,
				rootProps: { defaultValue: "apple", defaultInputValue: "x" },
			});

			expect(page.getByRole("combobox").element()).toHaveValue("x");
		});

		it("inputValue overrides derivation when provided", async () => {
			await render(ComboboxTree, {
				withPortal: false,
				rootProps: { value: "apple", inputValue: "x" },
			});

			expect(page.getByRole("combobox").element()).toHaveValue("x");
		});

		it("multiple mode initial input remains empty", async () => {
			const items = [
				{ value: "a", label: "A" },
				{ value: "b", label: "B" },
			];
			await render(ComboboxTree, { items, withPortal: false, rootProps: { multiple: true } });

			const input = page
				.getByRole("combobox")
				.elements()
				.find((element) => element.tagName === "INPUT");

			expect(input).toHaveValue("");
		});

		it("does not set input value for input-inside-popup pattern", async () => {
			await render(ComboboxTree, {
				inputInside: true,
				withTrigger: true,
				rootProps: { defaultOpen: true, defaultValue: "apple" },
			});

			const input = page
				.getByRole("combobox")
				.elements()
				.find((element) => element.tagName === "INPUT");

			expect(input).toHaveValue("");
		});
	});
});
