// Autocomplete.Value: filters and displays using label for {label} objects; uses itemToStringValue
// when object lacks label; filters and displays using value for {value} objects; renders current
// input value via function child; renders function child with empty string when no value typed…

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import AutocompleteTree from "./fixtures/autocomplete-tree.svelte";
import AutocompleteValueTree from "./fixtures/autocomplete-value-tree.svelte";

describe("Autocomplete.Root", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("object item stringification", () => {
		it("filters and displays using label for {label} objects", async () => {
			const items = [{ label: "United States" }, { label: "Canada" }, { label: "Australia" }];

			await render(AutocompleteTree, {
				items,
				label: (item: unknown) => (item as { label: string }).label,
			});

			const input = page.getByTestId("input").element();
			await userEvent.click(input);
			await userEvent.type(input, "can");

			// Should match the item by its label, not its value
			await vi.waitFor(() => {
				expect(page.getByRole("option").elements()).toHaveLength(1);
			});
			await userEvent.click(page.getByRole("option", { name: "Canada" }).element());

			expect(input).toHaveValue("Canada");
		});

		it("uses itemToStringValue when object lacks label", async () => {
			const items = [{ country: "United States" }, { country: "Canada" }, { country: "Australia" }];
			const country = (item: unknown) => (item as { country: string }).country;

			await render(AutocompleteTree, {
				items,
				label: country,
				rootProps: { itemToStringValue: country },
			});

			const input = page.getByTestId("input").element();
			await userEvent.click(input);
			await userEvent.type(input, "can");

			// Should match by the provided itemToStringValue mapping
			await vi.waitFor(() => {
				expect(page.getByRole("option").elements()).toHaveLength(1);
			});
			await userEvent.keyboard("{ArrowDown}");
			await userEvent.keyboard("{Enter}");

			expect(input).toHaveValue("Canada");
		});

		it("filters and displays using value for {value} objects", async () => {
			const items = [{ value: "United States" }, { value: "Canada" }, { value: "Australia" }];

			await render(AutocompleteTree, {
				items,
				label: (item: unknown) => (item as { value: string }).value,
			});

			const input = page.getByTestId("input").element();
			await userEvent.type(input, "can");

			await vi.waitFor(() => {
				expect(page.getByRole("option").elements()).toHaveLength(1);
			});
			await userEvent.click(page.getByRole("option", { name: "Canada" }).element());

			expect(input).toHaveValue("Canada");
		});
	});
});

describe("Autocomplete.Value", () => {
	describe("prop: children", () => {
		it("renders current input value via function child", async () => {
			await render(AutocompleteValueTree, {
				defaultValue: "hel",
				inTrigger: true,
				items: [
					{ value: "hello", text: "hello" },
					{ value: "help", text: "help" },
				],
			});

			expect(page.getByTestId("value").element()).toHaveTextContent("hel");
		});

		it("renders function child with empty string when no value typed", async () => {
			await render(AutocompleteValueTree, { markEmpty: true, items: [{ value: "a", text: "a" }] });

			expect(page.getByTestId("value").element()).toHaveTextContent("empty");
		});

		it("overrides the display when children is a static ReactNode", async () => {
			await render(AutocompleteValueTree, {
				defaultValue: "test-value",
				kind: "text",
				items: [{ value: "test-value", text: "Test" }],
			});

			expect(page.getByText("Custom Display Text", { exact: true }).element()).not.toBe(null);
		});

		it("renders complex ReactNode children", async () => {
			await render(AutocompleteValueTree, {
				defaultValue: "test",
				kind: "complex",
				items: [{ value: "test", text: "Test" }],
			});

			const element = page.getByTestId("complex").element();
			expect(element.querySelector("strong")).toHaveTextContent("Bold");
			expect(element.querySelector("em")).toHaveTextContent("italic");
		});
	});
});
