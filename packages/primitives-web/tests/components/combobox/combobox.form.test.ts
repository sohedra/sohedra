// Combobox (form): ignores scalar browser autofill in multiple mode; ignores unmatched browser
// autofill in single mode; submits stringified value to onFormSubmit when itemToStringValue is
// provided; submits to an external form when; submits multiple values to an external form when…

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { byTestId, describeHiddenInputType } from "../../conformance/conformance-hidden-input.js";
import { dispatch } from "../../kit/kit-events.js";
import { changeValue, hiddenInput, inputByValue, namedInput } from "../../kit/kit-form.js";
import { settle } from "../../kit/kit-frames.js";
import ComboboxAlone from "./fixtures/combobox-alone.svelte";
import ComboboxFrame from "./fixtures/combobox-frame.svelte";
import ComboboxInField from "./fixtures/combobox-in-field.svelte";
import ComboboxInputRef from "./fixtures/combobox-input-ref.svelte";
import ComboboxTree from "./fixtures/combobox-tree.svelte";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const ab = [
	{ value: "a", text: "a" },
	{ value: "b", text: "b" },
];

type Country = { code: string; label: string };

const countryLabel = (item: unknown) => (item as Country).label;

const countryCode = (item: unknown) => (item as Country).code;

function preventedSubmit() {
	let calls = 0;
	return {
		get calls() {
			return calls;
		},
		onsubmit(event: SubmitEvent) {
			event.preventDefault();
			calls += 1;
		},
	};
}

const spec = (value: string) => ({ value, text: value });

describe("Combobox.Root", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("coverage edge cases", () => {
		it("ignores scalar browser autofill in multiple mode", async () => {
			const onValueChange = vi.fn();
			await render(ComboboxTree, {
				items: ["apple"],
				withPortal: false,
				rootProps: { multiple: true, onValueChange },
			});
			const hidden = hiddenInput(document, "hidden");

			changeValue(hidden, "apple");
			await settle();

			expect(onValueChange).not.toHaveBeenCalled();
		});

		it("ignores unmatched browser autofill in single mode", async () => {
			const onValueChange = vi.fn();
			await render(ComboboxTree, {
				items: ["apple"],
				withPortal: false,
				rootProps: { name: "fruit", onValueChange },
			});
			const hidden = namedInput("fruit");

			changeValue(hidden, "orange");
			await settle();

			expect(onValueChange).not.toHaveBeenCalled();
		});
	});

	describe("Form", () => {
		it("submits stringified value to onFormSubmit when itemToStringValue is provided", async () => {
			const items = [
				{ code: "US", label: "United States" },
				{ code: "CA", label: "Canada" },
			];
			const handleFormSubmit = vi.fn();

			await render(ComboboxFrame, {
				sohedraForm: { onFormSubmit: handleFormSubmit },
				withSubmit: true,
				field: { name: "country" },
				tree: {
					items,
					label: countryLabel,
					rootProps: {
						itemToStringLabel: countryLabel,
						itemToStringValue: countryCode,
						defaultValue: items[0],
					},
				},
			});

			await userEvent.click(page.getByText("Submit", { exact: true }).element());

			expect(handleFormSubmit.mock.calls.length).toBe(1);
			expect(handleFormSubmit.mock.calls[0]![0]).toEqual({ country: "US" });
		});

		it("submits to an external form when `form` is provided", async () => {
			const submitSpy = vi.fn((event: SubmitEvent) => {
				event.preventDefault();
				return new FormData(event.currentTarget as HTMLFormElement).get("country");
			});
			const items = [
				{ code: "US", label: "United States" },
				{ code: "CA", label: "Canada" },
			];

			await render(ComboboxFrame, {
				externalForm: submitSpy,
				tree: {
					items,
					label: countryLabel,
					rootProps: {
						name: "country",
						form: "external-form",
						itemToStringLabel: countryLabel,
						itemToStringValue: countryCode,
						defaultValue: items[0],
					},
				},
			});

			dispatch(page.getByRole("button").element(), "click");

			expect(submitSpy.mock.calls.length).toBe(1);
			expect(submitSpy.mock.results.at(-1)?.value).toBe("US");
		});

		it("submits multiple values to an external form when `form` is provided", async () => {
			const submitSpy = vi.fn((event: SubmitEvent) => {
				event.preventDefault();
				return new FormData(event.currentTarget as HTMLFormElement).getAll("countries");
			});
			const items = [
				{ code: "US", label: "United States" },
				{ code: "CA", label: "Canada" },
				{ code: "AU", label: "Australia" },
			];

			await render(ComboboxFrame, {
				externalForm: submitSpy,
				tree: {
					items,
					label: countryLabel,
					rootProps: {
						multiple: true,
						name: "countries",
						form: "external-form",
						itemToStringLabel: countryLabel,
						itemToStringValue: countryCode,
						defaultValue: [items[0], items[2]],
					},
				},
			});

			dispatch(page.getByRole("button").element(), "click");

			expect(submitSpy.mock.calls.length).toBe(1);
			expect(submitSpy.mock.results.at(-1)?.value).toEqual(["US", "AU"]);
		});

		describe("serialization for object values", () => {
			const items = [
				{ value: "US", label: "United States" },
				{ value: "CA", label: "Canada" },
				{ value: "AU", label: "Australia" },
			];
			const valueLabel = (item: unknown) => (item as { label: string }).label;

			it("serializes {value,label} objects using their value field", async () => {
				await render(ComboboxFrame, {
					tree: {
						items,
						label: valueLabel,
						rootProps: { name: "country", itemToStringLabel: valueLabel, defaultValue: items[1] },
					},
				});

				const hiddenInput = inputByValue("CA");
				expect(hiddenInput.tagName).toBe("INPUT");
				expect(hiddenInput).toHaveAttribute("name", "country");
			});

			it("serializes multiple {value,label} objects into multiple hidden inputs", async () => {
				const values = [items[0]!, items[2]!];
				const view = await render(ComboboxFrame, {
					tree: {
						items,
						label: valueLabel,
						rootProps: {
							name: "countries",
							itemToStringLabel: valueLabel,
							multiple: true,
							defaultValue: values,
						},
					},
				});

				const hiddenInputs = view.container.querySelectorAll('input[name="countries"]');
				expect(hiddenInputs).toHaveLength(values.length);
				values.forEach((item, index) => {
					expect(hiddenInputs[index]).toHaveValue(item.value);
				});
			});

			it("falls back to itemToStringValue when object lacks value", async () => {
				const codeItems = [
					{ code: "US", name: "United States" },
					{ code: "CA", name: "Canada" },
					{ code: "AU", name: "Australia" },
				];
				const name = (item: unknown) => (item as { name: string }).name;

				const view = await render(ComboboxFrame, {
					tree: {
						items: codeItems,
						label: name,
						rootProps: {
							name: "country",
							itemToStringLabel: name,
							itemToStringValue: countryCode,
							defaultValue: codeItems[0],
						},
					},
				});

				const hiddenInput = view.container.querySelector('input[name="country"]');
				expect(hiddenInput).toHaveValue("US");
			});
		});

		it("triggers native HTML validation on submit", async () => {
			await render(ComboboxFrame, {
				sohedraForm: {},
				withSubmit: true,
				field: { name: "test", "data-testid": "field" },
				fieldError: true,
				fieldErrorProps: { match: "valueMissing" },
				fieldErrorText: "required",
				tree: { rootProps: { required: true }, rendered: [], withPortal: false },
			});

			const submit = page.getByText("Submit", { exact: true }).element();

			expect(page.getByTestId("error").query()).toBe(null);

			await userEvent.click(submit);

			const error = page.getByTestId("error").element();
			expect(error).toHaveTextContent("required");
		});

		it("focuses trigger and surfaces errors when input is inside popup", async () => {
			const submit = preventedSubmit();

			await render(ComboboxFrame, {
				sohedraForm: { onsubmit: submit.onsubmit },
				withSubmit: true,
				field: { name: "combobox" },
				fieldError: true,
				fieldErrorProps: { match: "valueMissing" },
				fieldErrorText: "required",
				tree: {
					rootProps: { required: true },
					inputInside: true,
					fieldInput: true,
					withTrigger: true,
					withValue: true,
					rendered: ab,
				},
			});

			expect(page.getByTestId("error").query()).toBe(null);

			await userEvent.click(page.getByText("Submit", { exact: true }).element());

			expect(submit.calls).toBe(0);

			const trigger = page.getByTestId("trigger").element();

			await vi.waitFor(() => expect(trigger).toHaveFocus());
			expect(trigger).toHaveAttribute("data-invalid", "");

			const error = page.getByTestId("error").element();
			expect(error).toHaveTextContent("required");

			await userEvent.click(trigger);

			const input = await vi.waitFor(() => page.getByTestId("input").element());
			expect(input).not.toHaveAttribute("data-invalid");
		});

		it("submits when input renders a field-aware input", async () => {
			const handleFormSubmit = vi.fn();

			await render(ComboboxFrame, {
				sohedraForm: { onFormSubmit: handleFormSubmit },
				withSubmit: true,
				field: { name: "country" },
				tree: { items: ["France", "Germany"], fieldInput: true, rootProps: { required: true } },
			});

			const input = page.getByTestId("input").element();
			expect(input).toHaveAttribute("name", "country");

			await userEvent.click(input);
			await userEvent.click(page.getByRole("option", { name: "France" }).element());
			await userEvent.click(page.getByText("Submit", { exact: true }).element());

			expect(handleFormSubmit.mock.calls.length).toBe(1);
			expect(handleFormSubmit.mock.calls[0]![0]).toEqual({ country: "France" });
		});

		it("submits when input inside popup renders a field-aware input", async () => {
			const handleFormSubmit = vi.fn();

			await render(ComboboxFrame, {
				sohedraForm: { onFormSubmit: handleFormSubmit },
				withSubmit: true,
				field: { name: "country" },
				tree: {
					items: ["France", "Germany"],
					fieldInput: true,
					inputInside: true,
					withTrigger: true,
					withValue: true,
					rootProps: { required: true },
				},
			});

			await userEvent.click(page.getByRole("combobox").element());
			const input = await vi.waitFor(() => page.getByTestId("input").element());
			expect(input).not.toHaveAttribute("name");

			await userEvent.click(page.getByRole("option", { name: "France" }).element());

			const hiddenInput = page.getByRole("textbox", { includeHidden: true }).element();
			expect(hiddenInput).toHaveAttribute("name", "country");
			expect(hiddenInput).toHaveValue("France");

			await userEvent.click(page.getByText("Submit", { exact: true }).element());

			expect(handleFormSubmit.mock.calls.length).toBe(1);
			expect(handleFormSubmit.mock.calls[0]![0]).toEqual({ country: "France" });
		});

		it("clears external errors on change", async () => {
			await render(ComboboxFrame, {
				sohedraForm: { errors: { combobox: "test" } },
				field: { name: "combobox" },
				fieldError: true,
				tree: { rendered: ab },
			});

			expect(page.getByTestId("error").element()).toHaveTextContent("test");

			const input = page.getByTestId("input").element();
			expect(input).toHaveAttribute("aria-invalid", "true");

			await userEvent.click(input);
			await settle();

			const option = page.getByRole("option", { name: "b" }).element();
			await wait(200);
			await userEvent.click(option);

			expect(page.getByTestId("error").query()).toBe(null);
			expect(input).not.toHaveAttribute("aria-invalid");
		});

		it("submits on Enter when no item is highlighted (does not prevent)", async () => {
			const submit = preventedSubmit();

			await render(ComboboxFrame, {
				sohedraForm: { onsubmit: submit.onsubmit },
				withSubmit: true,
				field: { name: "q" },
				tree: { items: ["apple", "banana"], rootProps: { openOnInputClick: true } },
			});

			const input = page.getByRole("combobox").element();
			await userEvent.click(input);
			// No navigation, so nothing highlighted
			await userEvent.keyboard("{Enter}");

			expect(submit.calls).toBe(1);
		});

		it("prevents submit on Enter when an item is highlighted", async () => {
			const submit = preventedSubmit();

			await render(ComboboxFrame, {
				sohedraForm: { onsubmit: submit.onsubmit },
				withSubmit: true,
				field: { name: "q" },
				tree: { items: ["alpha", "beta"], rootProps: { openOnInputClick: true } },
			});

			const input = page.getByRole("combobox").element();
			await userEvent.click(input);
			await userEvent.keyboard("{ArrowDown}");
			await userEvent.keyboard("{Enter}");

			expect(submit.calls).toBe(0);
		});
	});

	describe("selection behavior", () => {
		describe("multiple", () => {
			it("should create multiple hidden inputs for form submission", async () => {
				const items = ["a", "b", "c"];
				await render(ComboboxTree, {
					rendered: ["a", "b"].map(spec),
					rootProps: { multiple: true, value: items, name: "languages" },
				});

				items.forEach((item) => {
					const input = inputByValue(item);
					expect(input).toHaveAttribute("type", "hidden");
					expect(input.tagName).toBe("INPUT");
				});
			});

			it("does not submit multiple values when disabled", async () => {
				await render(ComboboxFrame, {
					form: {},
					tree: {
						withPortal: false,
						rootProps: { multiple: true, disabled: true, name: "x", defaultValue: ["a"] },
					},
				});

				const form = page.getByTestId("form").element() as HTMLFormElement;

				expect(new FormData(form).getAll("x")).toEqual([]);
			});
		});
	});

	describe("the hidden input's size", () => {
		it("sits at the viewport's corner with no size while unnamed, until it fails validation", async () => {
			const screen = await render(ComboboxAlone, { rootProps: { required: true } });
			const input = screen.container.querySelector('input[aria-hidden="true"]') as HTMLInputElement;
			expect(input.getBoundingClientRect()).toMatchObject({ top: 0, left: 0, width: 0, height: 0 });

			expect(input.checkValidity()).toBe(false);

			expect(input.getBoundingClientRect()).toMatchObject({ width: 1, height: 1 });
		});
	});
});

describeHiddenInputType("Combobox.Root", () => ({
	demo: ComboboxAlone,
	inField: ComboboxInField,
	inputRef: ComboboxInputRef,
	focusTarget: byTestId("input"),
}));
