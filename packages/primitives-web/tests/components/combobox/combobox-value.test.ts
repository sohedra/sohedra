// Combobox.Value: renders current selected value via function child; renders function child with
// null when no value selected; renders function child with complex objects; overrides the value
// display when children is a static ReactNode; renders complex ReactNode children; renders label…

import { createRawSnippet } from "svelte";
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { createOwner } from "../../kit/kit-owner.svelte.js";
import ComboboxValueTree from "./fixtures/combobox-value-tree.svelte";

/** The function child returning `<div data-testid="value">{format(value)}</div>`. */
function valueDiv(format: (value: unknown) => string) {
	return createRawSnippet((value: () => unknown) => ({
		render: () => `<div data-testid="value">${format(value())}</div>`,
	}));
}

const spec = (value: unknown, text: string) => ({ value, text });

// The original's ReactNode labels, placeholders and children, as snippets of fixed markup.
const html = (markup: string) => createRawSnippet(() => ({ render: () => markup }));
const formattedLabel = html('<span data-testid="label-node">Formatted Label</span>');
const bold = html("<strong>Bold Text</strong>");
const italic = html("<em>Italic Text</em>");
const placeholderNode = html('<span data-testid="placeholder">Select an option</span>');
const customDisplay = html("<span>Custom Display Text</span>");
const customText = html("<span>Custom Text</span>");
const complex = html(
	'<span data-testid="complex"><strong>Bold</strong> and <em>italic</em> text</span>',
);

class Labeled {
	value: string;
	label: string;

	constructor(value: string, label: string) {
		this.value = value;
		this.label = label;
	}
}

describe("Combobox.Value", () => {
	describe("prop: children", () => {
		it("renders current selected value via function child", async () => {
			await render(ComboboxValueTree, {
				place: "root",
				rootProps: { defaultValue: "b" },
				valueProps: { children: valueDiv((value) => String(value)) },
				rendered: [spec("a", "a"), spec("b", "b")],
			});

			expect(page.getByTestId("value").element()).toHaveTextContent("b");
		});

		it("renders function child with null when no value selected", async () => {
			await render(ComboboxValueTree, {
				place: "root",
				valueProps: {
					children: valueDiv((value) => (value === null ? "null" : String(value as string))),
				},
				rendered: [spec("a", "a")],
			});

			expect(page.getByTestId("value").element()).toHaveTextContent("null");
		});

		it("renders function child with complex objects", async () => {
			const complexValue = { id: 1, name: "Test", nested: { data: "value" } };

			await render(ComboboxValueTree, {
				place: "root",
				rootProps: { defaultValue: complexValue },
				valueProps: {
					children: valueDiv((value) => {
						const val = value as typeof complexValue | null;
						return val ? `${val.name} (${val.id})` : "No value";
					}),
				},
				rendered: [spec(complexValue, "Test Item")],
			});

			expect(page.getByTestId("value").element()).toHaveTextContent("Test (1)");
		});

		it("overrides the value display when children is a static ReactNode", async () => {
			await render(ComboboxValueTree, {
				place: "root",
				rootProps: { defaultValue: "test-value" },
				valueProps: { children: customDisplay },
				rendered: [spec("test-value", "Test")],
			});

			expect(page.getByText("Custom Display Text", { exact: true }).element()).not.toBe(null);
		});

		it("renders complex ReactNode children", async () => {
			await render(ComboboxValueTree, {
				place: "root",
				rootProps: { defaultValue: "test" },
				valueProps: { children: complex },
				rendered: [spec("test", "Test")],
			});

			const element = page.getByTestId("complex").element();
			expect(element.querySelector("strong")).toHaveTextContent("Bold");
			expect(element.querySelector("em")).toHaveTextContent("italic");
		});
	});

	describe("selected value with label property", () => {
		it("renders label from selected value object", async () => {
			const valueWithLabel = { value: "test", label: "Test Label" };

			await render(ComboboxValueTree, {
				rootProps: { defaultValue: valueWithLabel },
				rendered: [spec(valueWithLabel, "Test Item")],
			});

			expect(page.getByTestId("value").element()).toHaveTextContent("Test Label");
		});

		it("renders ReactNode label from selected value object", async () => {
			const valueWithLabel = { value: "test", label: formattedLabel };

			await render(ComboboxValueTree, {
				rootProps: { defaultValue: valueWithLabel },
				rendered: [spec(valueWithLabel, "Test Item")],
			});

			expect(page.getByTestId("label-node").element()).toHaveTextContent("Formatted Label");
		});

		it("handles selected value with null label", async () => {
			const valueWithNullLabel = { value: "test", label: null };

			await render(ComboboxValueTree, {
				rootProps: { defaultValue: valueWithNullLabel },
				rendered: [spec(valueWithNullLabel, "Test Item")],
			});

			// Should fall back to stringifyItem behavior
			expect(page.getByTestId("value").element()).toHaveTextContent("test");
		});
	});

	describe("items array format", () => {
		it("renders null item label from items array when no value selected", async () => {
			const items = [
				{ value: null, label: "Select item" },
				{ value: "a", label: "A" },
			];

			await render(ComboboxValueTree, { rootProps: { items } });

			expect(page.getByTestId("value").element()).toHaveTextContent("Select item");
		});

		it("renders null item label when input is inside popup and no defaultValue", async () => {
			const items = [
				{ value: null, label: "Select country" },
				{ value: "united-kingdom", label: "United Kingdom" },
			];

			await render(ComboboxValueTree, {
				rootProps: { items },
				inputInside: true,
				withEmpty: true,
				popupProps: { "aria-label": "Select country" },
			});

			expect(page.getByTestId("value").element()).toHaveTextContent("Select country");
		});

		it("displays the label from items array when value is selected", async () => {
			const items = [
				{ value: "sans", label: "Sans-serif" },
				{ value: "serif", label: "Serif" },
				{ value: "mono", label: "Monospace" },
			];

			await render(ComboboxValueTree, { rootProps: { defaultValue: items[1], items } });

			expect(page.getByTestId("value").element()).toHaveTextContent("Serif");
		});

		it("updates the label when value changes with items array", async () => {
			const items = [
				new Labeled("sans", "Sans-serif"),
				new Labeled("serif", "Serif"),
				new Labeled("mono", "Monospace"),
			];
			const owner = createOwner({
				value: items[0] as Labeled | null,
				items,
				onValueChange: (value: Labeled | null) => {
					owner.value = value;
				},
			});

			await render(ComboboxValueTree, {
				rootProps: owner,
				buttons: [
					{ label: "serif", onclick: () => (owner.value = items[1]!) },
					{ label: "mono", onclick: () => (owner.value = items[2]!) },
					{ label: "clear", onclick: () => (owner.value = null) },
				],
			});

			expect(page.getByTestId("value").element()).toHaveTextContent("Sans-serif");

			await userEvent.click(page.getByRole("button", { name: "serif" }).element());
			expect(page.getByTestId("value").element()).toHaveTextContent("Serif");

			await userEvent.click(page.getByRole("button", { name: "mono" }).element());
			expect(page.getByTestId("value").element()).toHaveTextContent("Monospace");

			await userEvent.click(page.getByRole("button", { name: "clear" }).element());
			expect(page.getByTestId("value").element()).toHaveTextContent("");
		});

		it("supports ReactNode labels in items array", async () => {
			const items = [
				{ value: "bold", label: bold },
				{ value: "italic", label: italic },
			];

			await render(ComboboxValueTree, {
				rootProps: { defaultValue: items[0], items },
				rendered: [spec(items[0], "Bold Text"), spec(items[1], "Italic Text")],
			});

			expect(page.getByTestId("value").element().querySelector("strong")).toHaveTextContent(
				"Bold Text",
			);
		});

		it("handles duplicate values in items array (uses first match)", async () => {
			const items = [
				{ value: "test", label: "First Label" },
				{ value: "test", label: "Second Label" },
				{ value: "other", label: "Other" },
			];

			await render(ComboboxValueTree, { rootProps: { defaultValue: items[0], items } });

			expect(page.getByTestId("value").element()).toHaveTextContent("First Label");
		});

		it("is not stale after items are updated", async () => {
			// Keep stable object identities for selected items
			const a = new Labeled("a", "a");
			const b = new Labeled("b", "b");
			let c: Labeled | null = null;
			const owner = createOwner({
				value: a as Labeled | null,
				items: [a, b],
				onValueChange: (value: Labeled | null) => {
					owner.value = value;
				},
			});

			function updateItems() {
				// mutate the label but keep the same object identity for `a`
				a.label = "a new";
				// introduce a new item `c` and keep reference to it for selection later
				c = new Labeled("c", "c");
				owner.items = [a, b, c];
			}

			await render(ComboboxValueTree, {
				rootProps: owner,
				buttons: [
					{ label: "update", onclick: updateItems },
					{ label: "select c", onclick: () => c && (owner.value = c) },
				],
			});

			expect(page.getByTestId("value").element()).toHaveTextContent("a");

			await userEvent.click(page.getByRole("button", { name: "update" }).element());
			expect(page.getByTestId("value").element()).toHaveTextContent("a new");

			await userEvent.click(page.getByRole("button", { name: "select c" }).element());
			expect(page.getByTestId("value").element()).toHaveTextContent("c");
		});
	});

	describe("grouped items", () => {
		it("handles grouped items correctly", async () => {
			const items = [
				{
					value: "fonts",
					items: [
						{ value: "sans", label: "Sans-serif" },
						{ value: "serif", label: "Serif" },
					],
				},
				{
					value: "sizes",
					items: [
						{ value: "small", label: "Small" },
						{ value: "large", label: "Large" },
					],
				},
			];

			await render(ComboboxValueTree, {
				rootProps: { defaultValue: items[0]!.items[1], items },
				grouped: true,
			});

			expect(page.getByTestId("value").element()).toHaveTextContent("Serif");
		});

		it("handles null items in grouped structure", async () => {
			const items = [
				{
					value: "options",
					items: [
						{ value: null, label: "None selected" },
						{ value: "option1", label: "Option 1" },
					],
				},
			];

			await render(ComboboxValueTree, { rootProps: { items }, grouped: true });

			expect(page.getByTestId("value").element()).toHaveTextContent("None selected");
		});
	});

	describe("multiple selection", () => {
		it("displays comma-separated labels from items array", async () => {
			const items = [
				{ value: "sans", label: "Sans-serif" },
				{ value: "serif", label: "Serif" },
				{ value: "mono", label: "Monospace" },
			];

			await render(ComboboxValueTree, {
				place: "span",
				rootProps: { defaultValue: [items[0], items[1]], items, multiple: true },
				inputInside: true,
				collection: true,
			});

			expect(page.getByTestId("value").element()).toHaveTextContent("Sans-serif, Serif");
		});

		it("supports ReactNode labels for multiple selections", async () => {
			const items = [
				{ value: "bold", label: bold },
				{ value: "italic", label: italic },
			];

			await render(ComboboxValueTree, {
				place: "span",
				rootProps: { defaultValue: items, items, multiple: true },
				collection: true,
			});

			const value = page.getByTestId("value").element();
			expect(value.querySelector("strong")).toHaveTextContent("Bold Text");
			expect(value.querySelector("em")).toHaveTextContent("Italic Text");
			expect(value).toHaveTextContent("Bold Text, Italic Text");
		});

		it("falls back to raw values when items are not provided", async () => {
			await render(ComboboxValueTree, {
				place: "span",
				rootProps: { defaultValue: ["serif", "mono"], multiple: true },
				rendered: [spec("serif", "Serif"), spec("mono", "Monospace")],
			});

			expect(page.getByTestId("value").element()).toHaveTextContent("serif, mono");
		});
	});

	describe("primitive values", () => {
		it("handles string values correctly", async () => {
			await render(ComboboxValueTree, {
				rootProps: { defaultValue: "test-string" },
				rendered: [spec("test-string", "Test String")],
			});

			expect(page.getByTestId("value").element()).toHaveTextContent("test-string");
		});

		it("handles number values correctly", async () => {
			await render(ComboboxValueTree, {
				rootProps: { defaultValue: 42 },
				rendered: [spec(42, "Forty Two")],
			});

			expect(page.getByTestId("value").element()).toHaveTextContent("42");
		});

		it("handles boolean values correctly", async () => {
			await render(ComboboxValueTree, {
				rootProps: { defaultValue: true },
				rendered: [spec(true, "True"), spec(false, "False")],
			});

			expect(page.getByTestId("value").element()).toHaveTextContent("true");
		});
	});

	describe("prop: itemToStringLabel", () => {
		it("uses custom itemToStringLabel function", async () => {
			const customitemToStringLabel = (item: unknown) => {
				if (item && typeof item === "object" && "name" in item) {
					return `Custom: ${String(item.name)}`;
				}
				return String(item);
			};

			const complexItem = { id: 1, name: "Test Item" };

			await render(ComboboxValueTree, {
				rootProps: { defaultValue: complexItem, itemToStringLabel: customitemToStringLabel },
				rendered: [spec(complexItem, "Test Item")],
			});

			expect(page.getByTestId("value").element()).toHaveTextContent("Custom: Test Item");
		});
	});

	describe("prop: placeholder", () => {
		const option1 = [spec("option1", "Option 1")];

		it("displays placeholder when no value is selected", async () => {
			await render(ComboboxValueTree, {
				valueProps: { placeholder: "Select an option" },
				rendered: option1,
			});

			expect(page.getByTestId("value").element()).toHaveTextContent("Select an option");
		});

		it("does not display placeholder when value is selected", async () => {
			await render(ComboboxValueTree, {
				rootProps: { defaultValue: "option1" },
				valueProps: { placeholder: "Select an option" },
				rendered: option1,
			});

			expect(page.getByTestId("value").element()).toHaveTextContent("option1");
		});

		it("children prop takes precedence over placeholder", async () => {
			await render(ComboboxValueTree, {
				valueProps: { placeholder: "Select an option", children: customText },
				rendered: option1,
			});

			expect(page.getByTestId("value").element()).toHaveTextContent("Custom Text");
		});

		it("children function takes precedence over placeholder", async () => {
			await render(ComboboxValueTree, {
				valueProps: {
					placeholder: "Select an option",
					children: createRawSnippet((value: () => unknown) => ({
						render: () => `<span>${String((value() as string) || "Function fallback")}</span>`,
					})),
				},
				rendered: option1,
			});

			expect(page.getByTestId("value").element()).toHaveTextContent("Function fallback");
		});

		it("null item label in items takes precedence over placeholder", async () => {
			const items = [
				{ value: null, label: "None" },
				{ value: "option1", label: "Option 1" },
			];

			await render(ComboboxValueTree, {
				rootProps: { items },
				valueProps: { placeholder: "Select an option" },
				rendered: [spec(null, "None"), spec("option1", "Option 1")],
			});

			expect(page.getByTestId("value").element()).toHaveTextContent("None");
		});

		it("uses placeholder when items have null value without label", async () => {
			const items = [
				{ value: null, label: null },
				{ value: "option1", label: "Option 1" },
			];

			await render(ComboboxValueTree, {
				rootProps: { items },
				valueProps: { placeholder: "Select an option" },
				rendered: [spec(null, "None"), spec("option1", "Option 1")],
			});

			expect(page.getByTestId("value").element()).toHaveTextContent("Select an option");
		});

		it("supports ReactNode as placeholder", async () => {
			await render(ComboboxValueTree, {
				valueProps: { placeholder: placeholderNode },
				rendered: option1,
			});

			expect(page.getByTestId("placeholder").element()).toHaveTextContent("Select an option");
		});

		it("displays placeholder when multiple mode has empty array", async () => {
			await render(ComboboxValueTree, {
				rootProps: { multiple: true, defaultValue: [] },
				valueProps: { placeholder: "Select options" },
				rendered: option1,
			});

			expect(page.getByTestId("value").element()).toHaveTextContent("Select options");
		});
	});
});
