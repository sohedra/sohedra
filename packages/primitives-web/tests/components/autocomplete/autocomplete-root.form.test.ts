// Autocomplete.Root (form): prevents submit on Enter when an item is highlighted by default
// (false); when true, clicking with pointer submits the owning form; uses the combobox input form
// when another unscoped control owns the validation ref; when true, pressing Enter in the Input…

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { formDataSpy } from "../../kit/kit-form.js";
import { settle } from "../../kit/kit-frames.js";
import ComboboxAutocompleteTree from "../combobox/fixtures/combobox-autocomplete-tree.svelte";
import AutocompleteBoundAutocomplete from "./fixtures/autocomplete-bound-autocomplete.svelte";
import AutocompleteForms from "./fixtures/autocomplete-forms.svelte";
import AutocompleteFrame from "./fixtures/autocomplete-frame.svelte";

describe("Autocomplete.Root", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("prop: submitOnItemClick", () => {
		it("prevents submit on Enter when an item is highlighted by default (false)", async () => {
			const handleSubmit = formDataSpy("search");

			await render(AutocompleteFrame, {
				form: { onsubmit: handleSubmit },
				field: { name: "search" },
				tree: { items: ["apple", "banana"], rootProps: { autoHighlight: true } },
			});

			const input = page.getByRole("combobox").element();
			await userEvent.click(page.getByRole("combobox").element());
			await userEvent.type(input, "a"); // open and highlight first
			await userEvent.keyboard("{Enter}");

			expect(handleSubmit).not.toHaveBeenCalled();
		});

		it("when true, clicking with pointer submits the owning form", async () => {
			const handleSubmit = formDataSpy("q");

			await render(AutocompleteFrame, {
				form: { onsubmit: handleSubmit },
				field: { name: "q" },
				tree: { items: ["alpha", "alpine"], rootProps: { submitOnItemClick: true } },
			});

			const input = page.getByRole("combobox").element() as HTMLInputElement;
			await userEvent.type(input, "al");

			const alphaButton = page.getByRole("option", { name: "alpha" }).element();
			await userEvent.click(alphaButton);

			expect(handleSubmit).toHaveBeenCalledTimes(1);
			expect(handleSubmit.mock.results.at(-1)?.value).toBe("alpha");
		});

		it("uses the combobox input form when another unscoped control owns the validation ref", async () => {
			const handleSubmit = vi.fn((event: SubmitEvent) => {
				event.preventDefault();
			});

			await render(AutocompleteFrame, {
				form: { onsubmit: handleSubmit },
				// Claims the shared validation ref so Autocomplete must fall back to its input form.
				withSwitch: true,
				tree: { rendered: ["alpha"], rootProps: { items: ["alpha"], submitOnItemClick: true } },
			});

			await userEvent.type(page.getByRole("combobox").element(), "a");
			await userEvent.click(page.getByRole("option", { name: "alpha" }).element());

			expect(handleSubmit).toHaveBeenCalledTimes(1);
		});

		it("when true, pressing Enter in the Input submits the owning form when an item is highlighted", async () => {
			const handleSubmit = formDataSpy("q");

			await render(AutocompleteFrame, {
				form: { onsubmit: handleSubmit },
				field: { name: "q" },
				tree: { items: ["alpha", "alpine"], rootProps: { submitOnItemClick: true } },
			});

			const input = page.getByRole("combobox").element() as HTMLInputElement;
			await userEvent.type(input, "al");
			await userEvent.keyboard("{ArrowDown}");

			const alphaButton = page.getByRole("option", { name: "alpha" }).element();
			expect(alphaButton).toHaveAttribute("data-highlighted");

			await userEvent.keyboard("{Enter}");

			expect(handleSubmit).toHaveBeenCalledTimes(1);
			expect(handleSubmit.mock.results.at(-1)?.value).toBe("alpha");
		});

		it("when true, clicking with pointer submits an associated external form when `form` is provided", async () => {
			const handleSubmit = formDataSpy("q");

			await render(AutocompleteFrame, {
				externalForm: handleSubmit,
				tree: {
					items: ["alpha", "alpine"],
					rootProps: { name: "q", form: "external-form", submitOnItemClick: true },
				},
			});

			const input = page.getByRole("combobox").element() as HTMLInputElement;
			await userEvent.type(input, "al");
			await userEvent.click(page.getByRole("option", { name: "alpha" }).element());

			expect(handleSubmit).toHaveBeenCalledTimes(1);
			expect(handleSubmit.mock.results.at(-1)?.value).toBe("alpha");
		});

		it("focusing the listbox should keep the input focused and maintain functionality", async () => {
			const handleSubmit = formDataSpy("q");

			await render(AutocompleteFrame, {
				form: { onsubmit: handleSubmit },
				field: { name: "q" },
				tree: {
					items: ["alpha", "alpine"],
					rootProps: { submitOnItemClick: true },
					listProps: { "data-testid": "listbox" },
				},
			});

			const input = page.getByRole("combobox").element() as HTMLInputElement;
			await userEvent.type(input, "al");
			await userEvent.keyboard("{ArrowDown}");

			const listbox = page.getByRole("listbox").element();
			const alphaOption = page.getByRole("option", { name: "alpha" }).element();
			await vi.waitFor(() => {
				expect(alphaOption).toHaveAttribute("data-highlighted");
			});

			listbox.focus();
			await settle();
			expect(input).toHaveFocus();

			await userEvent.keyboard("{Enter}");

			expect(handleSubmit).toHaveBeenCalledTimes(1);
			expect(handleSubmit.mock.results.at(-1)?.value).toBe("alpha");
		});

		const prevent = (event: SubmitEvent) => event.preventDefault();

		it("submits the form of the input when only the input is inside the form", async () => {
			const handleSubmit = vi.fn(prevent);
			await render(AutocompleteForms, { layout: "input-only", onSubmit: handleSubmit });

			await userEvent.type(page.getByRole("combobox"), "a");
			await userEvent.click(page.getByRole("option", { name: "alpha" }));

			expect(handleSubmit).toHaveBeenCalledTimes(1);
		});

		it("submits its own form when an unscoped control in another form owns the validation ref", async () => {
			const handleSubmit = vi.fn(prevent);
			const handleOtherSubmit = vi.fn(prevent);
			await render(AutocompleteForms, {
				layout: "two-forms",
				onSubmit: handleSubmit,
				onOtherSubmit: handleOtherSubmit,
			});

			await userEvent.type(page.getByRole("combobox"), "a");
			await userEvent.click(page.getByRole("option", { name: "alpha" }));

			expect(handleSubmit).toHaveBeenCalledTimes(1);
			expect(handleOtherSubmit).not.toHaveBeenCalled();
		});
	});

	describe("Form", () => {
		it("submits the typed input value when wrapped in Field.Root", async () => {
			const handleSubmit = formDataSpy("search");

			await render(AutocompleteFrame, {
				sohedraForm: { onsubmit: handleSubmit },
				withSubmit: true,
				field: { name: "search" },
				tree: { withPortal: false },
			});

			const input = page.getByTestId("input").element();
			await userEvent.type(input, "hello world");
			await userEvent.click(page.getByText("Submit", { exact: true }).element());

			expect(handleSubmit).toHaveBeenCalledTimes(1);
			expect(handleSubmit.mock.results.at(-1)?.value).toBe("hello world");
		});

		it("submits the typed input value when name is provided on Autocomplete.Root", async () => {
			const handleSubmit = formDataSpy("query");

			await render(AutocompleteFrame, {
				sohedraForm: { onsubmit: handleSubmit },
				withSubmit: true,
				field: { name: "query" },
				tree: { rendered: ["sohedra-ui"] },
			});

			const input = page.getByRole("combobox").element() as HTMLInputElement;
			await userEvent.type(input, "sohedra ui");

			expect(input.getAttribute("name"), "input should have name attribute").toBe("query");
			expect(input.value, "input should have typed value").toBe("sohedra ui");

			await userEvent.click(page.getByText("Submit", { exact: true }).element());

			expect(handleSubmit).toHaveBeenCalledTimes(1);
			expect(handleSubmit.mock.results.at(-1)?.value).toBe("sohedra ui");
		});

		it("submits the popup input value through native FormData when rendering a field-aware input", async () => {
			const handleSubmit = formDataSpy("search");

			await render(AutocompleteFrame, {
				sohedraForm: { onsubmit: handleSubmit },
				withSubmit: true,
				field: { name: "search" },
				tree: {
					items: ["alpha", "alpine"],
					withTrigger: true,
					withValue: true,
					inputInside: true,
					fieldInput: true,
				},
			});

			await userEvent.click(page.getByRole("combobox").element());
			const input = await vi.waitFor(() => page.getByTestId("input").element());
			expect(input).not.toHaveAttribute("name");

			await userEvent.click(page.getByRole("option", { name: "alpha" }).element());

			await vi.waitFor(() => {
				expect(page.getByRole("combobox").element()).toHaveTextContent("alpha");
			});

			await userEvent.click(page.getByText("Submit", { exact: true }).element());

			expect(handleSubmit).toHaveBeenCalledTimes(1);
			expect(handleSubmit.mock.results.at(-1)?.value).toBe("alpha");
		});

		it("submits the inline input value through native FormData", async () => {
			const handleSubmit = formDataSpy("search");

			await render(AutocompleteFrame, {
				sohedraForm: { onsubmit: handleSubmit },
				withSubmit: true,
				field: { name: "search" },
				tree: { items: ["alpha", "alpine"], rootProps: { inline: true }, bareList: true },
			});

			const input = page.getByTestId("input").element();
			expect(input).toHaveAttribute("name", "search");

			const hiddenInput = page.getByRole("textbox", { includeHidden: true }).element();
			expect(hiddenInput).not.toHaveAttribute("name");

			await userEvent.type(input, "alp");
			await userEvent.click(page.getByText("Submit", { exact: true }).element());

			expect(handleSubmit).toHaveBeenCalledTimes(1);
			expect(handleSubmit.mock.results.at(-1)?.value).toBe("alp");
		});

		it("submits a default popup input value through native FormData before the popup opens", async () => {
			const handleSubmit = formDataSpy("search");

			await render(AutocompleteFrame, {
				sohedraForm: { onsubmit: handleSubmit },
				withSubmit: true,
				field: { name: "search" },
				tree: {
					items: ["alpha", "alpine"],
					rootProps: { defaultValue: "alpha" },
					withTrigger: true,
					withValue: true,
					inputInside: true,
					fieldInput: true,
				},
			});

			await userEvent.click(page.getByText("Submit", { exact: true }).element());

			expect(handleSubmit).toHaveBeenCalledTimes(1);
			expect(handleSubmit.mock.results.at(-1)?.value).toBe("alpha");
		});

		it("submits to an external form when `form` is provided", async () => {
			const handleSubmit = formDataSpy("query");

			await render(AutocompleteFrame, {
				externalForm: handleSubmit,
				externalSubmit: true,
				tree: { rootProps: { name: "query", form: "external-form" }, withPortal: false },
			});

			await userEvent.type(page.getByTestId("input").element(), "sohedra ui");
			await userEvent.click(page.getByText("Submit", { exact: true }).element());

			expect(handleSubmit).toHaveBeenCalledTimes(1);
			expect(handleSubmit.mock.results.at(-1)?.value).toBe("sohedra ui");
		});

		it("triggers native validation when required and empty", async () => {
			await render(AutocompleteFrame, {
				sohedraForm: {},
				withSubmit: true,
				field: { name: "auto", "data-testid": "field" },
				fieldError: true,
				fieldErrorProps: { match: "valueMissing" },
				fieldErrorText: "required",
				tree: { rootProps: { required: true }, withPortal: false },
			});

			expect(page.getByTestId("error").query()).toBe(null);

			await userEvent.click(page.getByText("Submit", { exact: true }).element());

			const error = page.getByTestId("error").element();
			expect(error).toHaveTextContent("required");
		});

		it("clears external errors on change", async () => {
			await render(AutocompleteFrame, {
				sohedraForm: { errors: { autocomplete: "test" } },
				field: { name: "autocomplete" },
				fieldError: true,
				tree: { rendered: ["a", "b"] },
			});

			expect(page.getByTestId("error").element()).toHaveTextContent("test");

			const input = page.getByTestId("input").element();
			expect(input).toHaveAttribute("aria-invalid", "true");

			await userEvent.type(input, "test input");
			await settle();

			expect(page.getByTestId("error").query()).toBe(null);
			expect(input).not.toHaveAttribute("aria-invalid");
		});

		it("submits the input value directly (not selection value)", async () => {
			const handleSubmit = formDataSpy("search");

			await render(AutocompleteFrame, {
				sohedraForm: { onsubmit: handleSubmit },
				withSubmit: true,
				field: { name: "search" },
				tree: { rendered: ["apple", "banana"] },
			});

			const input = page.getByTestId("input").element();
			// Type something that doesn't exactly match any option
			await userEvent.type(input, "appl");
			await userEvent.click(page.getByText("Submit", { exact: true }).element());

			expect(handleSubmit).toHaveBeenCalledTimes(1);
			expect(handleSubmit.mock.results.at(-1)?.value).toBe("appl");
		});

		it("Enter submits when no item is highlighted", async () => {
			const handleSubmit = formDataSpy("search");

			await render(AutocompleteFrame, {
				sohedraForm: { onsubmit: handleSubmit },
				withSubmit: true,
				field: { name: "search" },
				tree: { items: ["alpha", "beta"], rootProps: { openOnInputClick: true } },
			});

			await userEvent.click(page.getByRole("combobox").element());
			await userEvent.keyboard("{Enter}");

			expect(handleSubmit).toHaveBeenCalledTimes(1);
		});

		it("pressing Enter in the Input submits the owning form when no item is highlighted", async () => {
			const handleSubmit = formDataSpy("q");

			await render(AutocompleteFrame, {
				sohedraForm: { onsubmit: handleSubmit },
				withSubmit: true,
				field: { name: "q" },
				tree: { items: ["alpha", "alpine"], rootProps: { submitOnItemClick: true } },
			});

			const input = page.getByRole("combobox").element() as HTMLInputElement;

			await userEvent.type(input, "xyz");
			await userEvent.keyboard("{Enter}");

			expect(handleSubmit).toHaveBeenCalledTimes(1);
			expect(handleSubmit.mock.results.at(-1)?.value).toBe("xyz");
		});

		it("pressing Enter in the List when it has focus submits the owning form", async () => {
			const handleSubmit = formDataSpy("q");

			await render(AutocompleteFrame, {
				sohedraForm: { onsubmit: handleSubmit },
				field: { name: "q" },
				tree: { items: ["alpha", "alpine"], rootProps: { submitOnItemClick: true } },
			});

			const input = page.getByRole("combobox").element() as HTMLInputElement;
			await userEvent.type(input, "al");
			await userEvent.keyboard("{ArrowDown}");

			const alphaButton = page.getByRole("option", { name: "alpha" }).element();
			expect(alphaButton).toHaveAttribute("data-highlighted");

			const list = page.getByRole("listbox").element();
			list.focus();
			await settle();

			await userEvent.keyboard("{Enter}");

			expect(handleSubmit).toHaveBeenCalledTimes(1);
			expect(handleSubmit.mock.results.at(-1)?.value).toBe("alpha");
		});
	});
});

describe("<Autocomplete.Root /> (Sohedra)", () => {
	describe("form reset", () => {
		it("restores defaultValue without onValueChange", async () => {
			const onValueChange = vi.fn();
			await render(AutocompleteBoundAutocomplete, {
				bound: false,
				rootProps: { defaultValue: "Bern", onValueChange },
			});
			const input = page.getByTestId("input").element() as HTMLInputElement;

			await userEvent.clear(input);
			await userEvent.type(input, "x");
			const calls = onValueChange.mock.calls.length;

			(page.getByTestId("form").element() as HTMLFormElement).reset();
			await vi.waitFor(() => expect(input).toHaveValue("Bern"));
			expect(onValueChange).toHaveBeenCalledTimes(calls);
		});

		it("writes the default to a bound value and drops a completion", async () => {
			await render(AutocompleteBoundAutocomplete, {
				initial: "Bern",
				rootProps: { defaultValue: "Bern", mode: "both" },
			});
			const input = page.getByTestId("input").element() as HTMLInputElement;

			await userEvent.clear(input);
			await userEvent.type(input, "a");
			await userEvent.keyboard("{ArrowDown}");
			expect(input).toHaveValue("Amsterdam");

			(page.getByTestId("form").element() as HTMLFormElement).reset();
			await vi.waitFor(() => expect(input).toHaveValue("Bern"));
			expect(page.getByTestId("value").element()).toHaveTextContent("Bern");
		});
	});
});

describe("Combobox.Root", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("coverage edge cases", () => {
		it("does not request form submission when no form owns the autocomplete", async () => {
			await render(ComboboxAutocompleteTree, {
				rendered: ["apple"],
				rootProps: { defaultOpen: true, submitOnItemClick: true },
			});

			dispatch(page.getByRole("option", { name: "apple" }).element(), "click");
			expect(page.getByRole("combobox").element()).toHaveValue("apple");
		});

		it("does not request form submission when requestSubmit is unavailable", async () => {
			await render(ComboboxAutocompleteTree, {
				rendered: ["apple"],
				formLabel: "search",
				rootProps: { defaultOpen: true, submitOnItemClick: true },
			});
			const form = page.getByRole("form", { name: "search" }).element();
			Object.defineProperty(form, "requestSubmit", { configurable: true, value: undefined });

			dispatch(page.getByRole("option", { name: "apple" }).element(), "click");
			expect(page.getByRole("combobox").element()).toHaveValue("apple");
		});
	});
});
