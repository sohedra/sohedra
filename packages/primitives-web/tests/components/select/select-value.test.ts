// Select.Value: the text it shows for the value, from its children, the root's items (an object or
// an array, with text or snippet labels), itemToStringLabel or the raw value; a multiple value's
// labels; and its placeholder.

import { type ComponentProps, createRawSnippet } from "svelte";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { hiddenInput } from "../../kit/kit-form.js";
import SelectDemo from "./fixtures/select-demo.svelte";

const FONT_ITEMS = [
	{ value: "sans", label: "Sans-serif" },
	{ value: "serif", label: "Serif" },
	{ value: "mono", label: "Monospace" },
];
const PLACEHOLDER = { placeholder: "Select an option" };

const value = () => page.getByTestId("value");
const html = (markup: string) => createRawSnippet(() => ({ render: () => markup }));

/** The demo, its Select.Value with a test id and, unless `valueProps` gives one, no placeholder. */
function setup({ valueProps, ...props }: ComponentProps<typeof SelectDemo> = {}) {
	return render(SelectDemo, {
		...props,
		valueProps: { "data-testid": "value", placeholder: undefined, ...valueProps },
	});
}

describe("Select.Value", () => {
	describe("its children", () => {
		it("are called with the value", async () => {
			const children = vi.fn((current: unknown) => String(current));
			await setup({ value: "1", format: children, items: [{ value: "1", label: "one" }] });

			await userEvent.click(page.getByText("1"));
			await expect.element(page.getByRole("listbox")).toBeVisible();

			expect(children.mock.calls[0]?.[0]).toBe("1");
			expect(children.mock.calls.at(-1)?.[0]).toBe("1");
		});

		it("replace the text with what they render", async () => {
			await setup({ value: "1", format: () => "one" });

			await expect.element(page.getByText("one")).toBeVisible();
			expect(page.getByText("one").query()).not.toBe(null);
		});
	});

	describe("with the root's items as an object", () => {
		const items = { sans: "Sans-serif", serif: "Serif", mono: "Monospace" };

		it("shows the value's label when it has no children", async () => {
			await setup({ value: "sans", rootProps: { items }, items: FONT_ITEMS });

			await expect.element(value()).toHaveTextContent("Sans-serif");
		});

		it("shows the label of each value the app sets", async () => {
			const screen = await setup({ value: "sans", rootProps: { items }, items: FONT_ITEMS });
			await expect.element(value()).toHaveTextContent("Sans-serif");

			await screen.rerender({ value: "serif" });
			await expect.element(value()).toHaveTextContent("Serif");
			await screen.rerender({ value: "mono" });
			await expect.element(value()).toHaveTextContent("Monospace");
		});

		it("shows the raw value when the object has no label for it", async () => {
			await setup({
				value: "unknown",
				rootProps: { items: { sans: "Sans-serif", serif: "Serif" } },
			});

			await expect.element(value()).toHaveTextContent("unknown");
		});

		it("renders a snippet label", async () => {
			await setup({
				value: "sans",
				rootProps: {
					items: { sans: html("<span>Sans-serif</span>"), serif: html("<span>Serif</span>") },
				},
			});

			await expect.element(value().getByText("Sans-serif")).toBeVisible();
			expect(value().element().querySelector("span")).toHaveTextContent("Sans-serif");
		});

		it("finds the label of a null value under the null key", async () => {
			await setup({
				value: null,
				rootProps: { items: { sans: "Sans-serif", serif: "Serif", null: "Null" } },
			});

			await expect.element(value()).toHaveTextContent("Null");
		});
	});

	describe("with the root's items as an array", () => {
		const items = [
			{ value: "sans", label: "Sans-serif" },
			{ value: "serif", label: "Serif" },
			{ value: "mono", label: "Monospace" },
		];

		it("shows the value's label when it has no children", async () => {
			await setup({ value: "serif", rootProps: { items }, items: FONT_ITEMS });

			await expect.element(value()).toHaveTextContent("Serif");
		});

		it("shows the label of each value the app sets", async () => {
			const screen = await setup({ value: "sans", rootProps: { items }, items });
			await expect.element(value()).toHaveTextContent("Sans-serif");

			await screen.rerender({ value: "serif" });
			await expect.element(value()).toHaveTextContent("Serif");
			await screen.rerender({ value: "mono" });
			await expect.element(value()).toHaveTextContent("Monospace");
		});

		it("shows the raw value when the array has no item for it", async () => {
			await setup({ value: "unknown", rootProps: { items: items.slice(0, 2) } });

			await expect.element(value()).toHaveTextContent("unknown");
		});

		it("renders a snippet label", async () => {
			await setup({
				value: "bold",
				rootProps: {
					items: [
						{ value: "bold", label: html("<strong>Bold Text</strong>") },
						{ value: "italic", label: html("<em>Italic Text</em>") },
					],
				},
			});

			await expect.element(value().getByText("Bold Text")).toBeVisible();
			expect(value().element().querySelector("strong")).toHaveTextContent("Bold Text");
		});

		it("shows the new label once the items change, and a value they newly hold", async () => {
			const screen = await setup({
				value: "a",
				rootProps: {
					items: [
						{ value: "a", label: "a" },
						{ value: "b", label: "b" },
					],
				},
				items: [
					{ value: "a", label: "a" },
					{ value: "b", label: "b" },
				],
			});
			await expect.element(value()).toHaveTextContent("a");

			const next = [
				{ value: "a", label: "a new" },
				{ value: "b", label: "b new" },
				{ value: "c", label: "c" },
			];
			await screen.rerender({ rootProps: { items: next }, items: next });
			await expect.element(value()).toHaveTextContent("a new");
			await screen.rerender({ value: "c" });
			await expect.element(value()).toHaveTextContent("c");
		});
	});

	describe("with itemToStringLabel", () => {
		it("shows the label it gives an object value", async () => {
			const items = [
				{ country: "United States", code: "US" },
				{ country: "Canada", code: "CA" },
			];
			await setup({
				value: items[1],
				rootProps: {
					itemToStringLabel: (item) => (item as { country: string }).country,
					itemToStringValue: (item) => (item as { code: string }).code,
				},
				items: items.map((item) => ({ value: item, label: item.country })),
			});

			await expect.element(value()).toHaveTextContent("Canada");
		});

		it("falls back to an object value's label and value without it", async () => {
			const items = [
				{ label: "United States", value: "US" },
				{ label: "Canada", value: "CA" },
			];
			const screen = await setup({
				value: items[1],
				rootProps: { name: "country" },
				items: items.map((item) => ({ value: item, label: item.label })),
			});

			await expect.element(value()).toHaveTextContent("Canada");
			expect(hiddenInput(screen.container, "text")).toHaveValue("CA");
		});
	});

	describe("children over the root's items", () => {
		it("shows what its children render over an object's label", async () => {
			await setup({
				value: "sans",
				rootProps: { items: { sans: "Sans-serif", serif: "Serif" } },
				format: () => "Custom Text",
			});

			await expect.element(value()).toHaveTextContent("Custom Text");
		});

		it("shows what its children render for the value over an array's label", async () => {
			await setup({
				value: "sans",
				rootProps: {
					items: [
						{ value: "sans", label: "Sans-serif" },
						{ value: "serif", label: "Serif" },
					],
				},
				format: (current) => `Custom: ${String(current)}`,
			});

			await expect.element(value()).toHaveTextContent("Custom: sans");
		});
	});

	it("shows each value the app sets, through its children", async () => {
		const screen = await setup({
			value: null,
			items: [
				{ value: "1", label: "1" },
				{ value: "2", label: "2" },
			],
			format: (current) => (current as string | null) ?? "initial",
		});
		await userEvent.click(page.getByText("initial"));
		await expect.element(page.getByRole("listbox")).toBeVisible();

		await screen.rerender({ value: "1" });
		await expect.element(value()).toHaveTextContent("1");
		await screen.rerender({ value: "2" });
		await expect.element(value()).toHaveTextContent("2");
		await screen.rerender({ value: null });
		await expect.element(value()).toHaveTextContent("initial");
	});

	describe("with multiple", () => {
		it("joins the labels an object gives with commas", async () => {
			await setup({
				value: ["sans", "serif"],
				rootProps: {
					items: { sans: "Sans-serif", serif: "Serif", mono: "Monospace" },
					multiple: true,
				},
			});

			await expect.element(value()).toHaveTextContent("Sans-serif, Serif");
		});

		it("joins the labels an array gives with commas", async () => {
			await setup({
				value: ["serif", "mono"],
				rootProps: {
					items: [
						{ value: "serif", label: "Serif" },
						{ value: "mono", label: "Monospace" },
					],
					multiple: true,
				},
			});

			await expect.element(value()).toHaveTextContent("Serif, Monospace");
		});

		it("renders the snippet labels of every value", async () => {
			await setup({
				value: ["bold", "italic"],
				rootProps: {
					multiple: true,
					items: [
						{ value: "bold", label: html("<strong>Bold Text</strong>") },
						{ value: "italic", label: html("<em>Italic Text</em>") },
					],
				},
			});

			await expect.element(value()).toHaveTextContent("Bold Text, Italic Text");
			expect(value().element().querySelector("strong")).toHaveTextContent("Bold Text");
			expect(value().element().querySelector("em")).toHaveTextContent("Italic Text");
		});

		it("joins the raw values without items", async () => {
			await setup({ value: ["serif", "mono"], rootProps: { multiple: true } });

			await expect.element(value()).toHaveTextContent("serif, mono");
		});

		it("shows one value alone", async () => {
			await setup({ value: ["sans"], rootProps: { multiple: true } });

			await expect.element(value()).toHaveTextContent("sans");
		});

		it("shows nothing for an empty value", async () => {
			await setup({ value: [], rootProps: { multiple: true } });

			await expect.element(value()).toHaveTextContent("");
		});

		it("calls its children with the list of values", async () => {
			const children = vi.fn(
				(values: unknown) =>
					`Selected: ${Array.isArray(values) ? values.join(" + ") : String(values)}`,
			);
			await setup({
				value: ["sans", "serif"],
				rootProps: { items: { sans: "Sans-serif", serif: "Serif" }, multiple: true },
				format: children,
			});

			await expect.element(page.getByText("Selected: sans + serif")).toBeVisible();
			expect(page.getByText("Selected: sans + serif").query()).not.toBe(null);
			expect(children.mock.calls[0]?.[0]).toEqual(["sans", "serif"]);
		});

		it("shows what its children render over the items' labels", async () => {
			await setup({
				value: ["sans", "serif"],
				rootProps: { items: { sans: "Sans-serif", serif: "Serif" }, multiple: true },
				format: () => "Custom Multiple Text",
			});

			await expect.element(value()).toHaveTextContent("Custom Multiple Text");
		});

		it("calls its children with an empty list when there is no value", async () => {
			const renderValue = vi.fn((_current: unknown) => "");
			await setup({ rootProps: { multiple: true }, format: renderValue });

			await expect.element(value()).toBeInTheDocument();
			expect((renderValue.mock.calls[0] as unknown[])?.[0]).toEqual([]);
		});
	});

	describe("its placeholder", () => {
		it("shows while no value is selected", async () => {
			await setup({ valueProps: PLACEHOLDER });

			await expect.element(value()).toHaveTextContent("Select an option");
		});

		it("shows for a null value", async () => {
			await setup({ value: null, valueProps: PLACEHOLDER });

			await expect.element(value()).toHaveTextContent("Select an option");
		});

		it("gives way to a selected value", async () => {
			await setup({
				value: "option1",
				valueProps: PLACEHOLDER,
				items: [{ value: "option1", label: "Option 1" }],
			});

			await expect.element(value()).toHaveTextContent("option1");
		});

		it("gives way to what the children render", async () => {
			await setup({ valueProps: PLACEHOLDER, format: () => "Custom Text" });

			await expect.element(value()).toHaveTextContent("Custom Text");
		});

		it("gives way to what the children render for no value", async () => {
			await setup({
				valueProps: PLACEHOLDER,
				format: (current) => (current as string) || "Function fallback",
			});

			await expect.element(value()).toHaveTextContent("Function fallback");
		});

		it("gives way to the label of a null item in the array", async () => {
			const items = [
				{ value: null, label: "None" },
				{ value: "option1", label: "Option 1" },
			];
			await setup({ rootProps: { items }, valueProps: PLACEHOLDER, items });

			await expect.element(value()).toHaveTextContent("None");
		});

		it("shows when the array's null item has no label", async () => {
			await setup({
				rootProps: {
					items: [
						{ value: null, label: null },
						{ value: "option1", label: "Option 1" },
					],
				},
				valueProps: PLACEHOLDER,
				items: [
					{ value: null, label: "None" },
					{ value: "option1", label: "Option 1" },
				],
			});

			await expect.element(value()).toHaveTextContent("Select an option");
		});

		it("shows when the object has no null key", async () => {
			await setup({
				rootProps: { items: { option1: "Option 1", option2: "Option 2" } },
				valueProps: PLACEHOLDER,
			});

			await expect.element(value()).toHaveTextContent("Select an option");
		});

		it("gives way to the object's label under the null key", async () => {
			await setup({
				rootProps: { items: { null: "None", option1: "Option 1" } },
				valueProps: PLACEHOLDER,
			});

			await expect.element(value()).toHaveTextContent("None");
		});

		it("renders a snippet", async () => {
			await setup({
				valueProps: {
					placeholder: html('<span data-testid="placeholder">Select an option</span>'),
				},
			});

			await expect.element(page.getByTestId("placeholder")).toHaveTextContent("Select an option");
		});
	});
});
