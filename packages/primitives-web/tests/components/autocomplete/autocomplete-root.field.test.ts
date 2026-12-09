// Autocomplete.Root (field): sets; [data-touched]; [data-dirty]; adds [data-filled] attribute when
// input has content; adds [data-filled] attribute when already filled with defaultValue; [data-
// focused]; [data-invalid]; [data-valid]; prop: validate; prop: validationMode=onSubmit; prop:…

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import ComboboxAutocompleteTree from "../combobox/fixtures/combobox-autocomplete-tree.svelte";
import AutocompleteFrame from "./fixtures/autocomplete-frame.svelte";

const selectOptions = [
	{ value: "", text: "Select" },
	{ value: "1", text: "Option 1" },
];

describe("Autocomplete.Root", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("Field", () => {
		it("sets `required` on the visible input", async () => {
			await render(AutocompleteFrame, {
				field: {},
				tree: { rootProps: { required: true }, positionerOnly: true },
			});

			expect(page.getByTestId("input").element()).toHaveAttribute("required");
		});

		it("[data-touched]", async () => {
			await render(AutocompleteFrame, { field: {}, tree: { rendered: selectOptions } });

			const input = page.getByTestId("input").element();

			expect(input).not.toHaveAttribute("data-touched");

			dispatch(input, "focus");
			dispatch(input, "blur");

			await settle();

			expect(input).toHaveAttribute("data-touched", "");
		});

		it("[data-dirty]", async () => {
			await render(AutocompleteFrame, {
				field: {},
				tree: { rendered: selectOptions },
			});

			const input = page.getByTestId("input").element();

			expect(input).not.toHaveAttribute("data-dirty");

			await userEvent.type(input, "test");
			await settle();

			expect(input).toHaveAttribute("data-dirty", "");
		});

		describe("[data-filled]", () => {
			it("adds [data-filled] attribute when input has content", async () => {
				await render(AutocompleteFrame, {
					field: {},
					tree: { rendered: selectOptions },
				});

				const input = page.getByTestId("input").element();

				expect(input).not.toHaveAttribute("data-filled");

				await userEvent.type(input, "test input");
				await settle();

				expect(input).toHaveAttribute("data-filled", "");
			});

			it("adds [data-filled] attribute when already filled with defaultValue", async () => {
				await render(AutocompleteFrame, {
					field: {},
					tree: {
						rendered: [{ value: "1", text: "Option 1" }],
						rootProps: { defaultValue: "initial value" },
					},
				});

				const input = page.getByTestId("input").element();

				expect(input).toHaveAttribute("data-filled");
			});
		});

		it("[data-focused]", async () => {
			await render(AutocompleteFrame, { field: {}, tree: { rendered: selectOptions } });

			const input = page.getByTestId("input").element();

			expect(input).not.toHaveAttribute("data-focused");

			dispatch(input, "focus");

			expect(input).toHaveAttribute("data-focused", "");

			dispatch(input, "blur");

			expect(input).not.toHaveAttribute("data-focused");
		});

		it("[data-invalid]", async () => {
			await render(AutocompleteFrame, {
				field: { invalid: true },
				tree: { rendered: [{ value: "1", text: "Option 1" }] },
			});

			const input = page.getByTestId("input").element();

			expect(input).toHaveAttribute("data-invalid", "");
		});

		it("[data-valid]", async () => {
			await render(AutocompleteFrame, {
				field: { validationMode: "onBlur" },
				tree: { rendered: [{ value: "1", text: "Option 1" }], rootProps: { required: true } },
			});

			const input = page.getByRole("combobox").element();
			expect(input).not.toHaveAttribute("data-valid");
			expect(input).not.toHaveAttribute("data-invalid");

			await userEvent.type(input, "ok");
			input.blur();
			await settle();
			await settle();

			expect(input).toHaveAttribute("data-valid", "");
			expect(input).not.toHaveAttribute("data-invalid");
		});

		it("prop: validate", async () => {
			await render(AutocompleteFrame, {
				field: { validationMode: "onBlur", validate: () => "error" },
				tree: { positionerOnly: true },
			});

			const input = page.getByTestId("input").element();
			expect(input).not.toHaveAttribute("aria-invalid");

			dispatch(input, "focus");
			dispatch(input, "blur");
			await settle();
			expect(input).toHaveAttribute("aria-invalid", "true");
		});

		it("prop: validationMode=onSubmit", async () => {
			await render(AutocompleteFrame, {
				sohedraForm: {},
				withSubmit: true,
				field: { validate: (value: unknown) => (value === "one" ? "error" : null) },
				tree: {
					rendered: [
						{ value: "one", text: "Option 1" },
						{ value: "two", text: "Option 2" },
					],
					rootProps: { required: true },
				},
			});

			const input = page.getByTestId("input").element();
			expect(input).not.toHaveAttribute("aria-invalid");

			await userEvent.click(page.getByText("Submit", { exact: true }).element());
			expect(input).toHaveAttribute("aria-invalid", "true");

			await userEvent.type(input, "two");
			expect(input).not.toHaveAttribute("aria-invalid");

			await userEvent.clear(input);
			await userEvent.type(input, "one");
			expect(input).toHaveAttribute("aria-invalid", "true");

			await userEvent.clear(input);
			await userEvent.type(input, "three");
			expect(input).not.toHaveAttribute("aria-invalid");
		});

		it("prop: validationMode=onChange", async () => {
			await render(AutocompleteFrame, {
				field: {
					validationMode: "onChange",
					validate: (value: unknown) => (value === "invalid" ? "error" : null),
				},
				tree: { rendered: [{ value: "valid", text: "Valid Option" }] },
			});

			const input = page.getByTestId("input").element();

			expect(input).not.toHaveAttribute("aria-invalid");

			await userEvent.type(input, "invalid");

			expect(input).toHaveAttribute("aria-invalid", "true");
		});

		it("prop: validationMode=onBlur", async () => {
			await render(AutocompleteFrame, {
				field: {
					validationMode: "onBlur",
					validate: (value: unknown) => (value === "invalid" ? "error" : null),
				},
				fieldError: true,
				tree: { rendered: [{ value: "valid", text: "Valid Option" }] },
			});

			const input = page.getByTestId("input").element();

			expect(input).not.toHaveAttribute("aria-invalid");

			await userEvent.type(input, "invalid");

			dispatch(input, "blur");

			await vi.waitFor(() => {
				expect(input).toHaveAttribute("aria-invalid", "true");
			});
		});

		it("Field.Label", async () => {
			await render(AutocompleteFrame, {
				field: {},
				spanLabel: true,
				tree: { positionerOnly: true },
			});

			expect(page.getByTestId("input").element()).toHaveAttribute(
				"aria-labelledby",
				page.getByTestId("label").element().id,
			);
		});

		it("Field.Description", async () => {
			await render(AutocompleteFrame, {
				field: {},
				description: true,
				tree: { positionerOnly: true },
			});

			expect(page.getByTestId("input").element()).toHaveAttribute(
				"aria-describedby",
				page.getByTestId("description").element().id,
			);
		});
	});
});

describe("Combobox.Root", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("coverage edge cases", () => {
		it("validates the autocomplete input when focus leaves its popup", async () => {
			const validate = vi.fn();
			await render(ComboboxAutocompleteTree, {
				field: { validationMode: "onBlur", validate },
				inputInside: true,
				defaultValue: "query",
				rootProps: { defaultOpen: true },
			});

			await userEvent.click(document.body);

			await vi.waitFor(() => {
				expect(validate).toHaveBeenCalledWith("query", expect.anything());
			});
		});
	});
});
