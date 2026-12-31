// Select in a form: its hidden inputs (events, id, name, required, autocomplete, the focus a form
// gives them), a text set on them from outside as autofill does, what a form submits, and a reset.

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { hiddenInput as findHiddenInput } from "../../kit/kit-form.js";
import SelectDemo from "./fixtures/select-demo.svelte";
import SelectInForm from "./fixtures/select-in-form.svelte";

const AB = [
	{ value: "a", label: "a" },
	{ value: "b", label: "b" },
];
const ABC = [...AB, { value: "c", label: "c" }];
const COUNTRIES = [
	{ country: "United States", code: "US" },
	{ country: "Canada", code: "CA" },
	{ country: "Australia", code: "AU" },
];
const PLAIN_COUNTRIES = [
	{ value: "US", label: "United States" },
	{ value: "CA", label: "Canada" },
];
const byCountry = (item: { country: string }) => item.country;
const byCode = (item: { code: string }) => item.code;
const countryItems = (items = COUNTRIES) =>
	items.map((item) => ({ value: item, label: item.country }));

const trigger = () => page.getByRole("combobox");

function hiddenInput(): HTMLInputElement {
	return page.getByTestId("form").element().querySelector("input[name=fruit]") as HTMLInputElement;
}

function recordEvents(input: HTMLInputElement): string[] {
	const events: string[] = [];
	const form = input.form as HTMLFormElement;
	form.addEventListener("input", (event) => event.target === input && events.push("input"));
	form.addEventListener("change", (event) => event.target === input && events.push("change"));
	return events;
}

/** A browser's autofill: it sets the hidden input's text and announces it, with no user input. */
function autofill(input: HTMLInputElement, text: string) {
	input.value = text;
	dispatch(input, "change");
}

/** An `onSubmit` spy that returns the submitted entries named `name`. */
function submitSpy(name: string, all = false) {
	return vi.fn((event: SubmitEvent) => {
		const data = new FormData(event.currentTarget as HTMLFormElement);
		return all ? data.getAll(name) : data.get(name);
	});
}

describe("Select.Root", () => {
	describe("the hidden input", () => {
		it("fires a bubbling input then change, once, when the user chooses an item", async () => {
			await render(SelectDemo, { form: true, rootProps: { name: "fruit" } });
			const events = recordEvents(hiddenInput());

			await userEvent.click(page.getByRole("combobox"));
			await userEvent.click(page.getByRole("option", { name: "Banana" }));

			await expect.element(page.getByRole("combobox")).toHaveTextContent("banana");
			expect(hiddenInput().value).toBe("banana");
			expect(events).toEqual(["input", "change"]);
		});

		it("fires nothing for a value the app sets", async () => {
			const screen = await render(SelectDemo, { form: true, rootProps: { name: "fruit" } });
			const events = recordEvents(hiddenInput());

			await screen.rerender({ value: "cherry" });

			await expect.poll(() => hiddenInput().value).toBe("cherry");
			expect(events).toEqual([]);
		});

		it("fires nothing for a change the app cancels", async () => {
			await render(SelectDemo, {
				form: true,
				rootProps: { name: "fruit", onValueChange: (_value, details) => details.cancel() },
			});
			const events = recordEvents(hiddenInput());

			await userEvent.click(page.getByRole("combobox"));
			await userEvent.click(page.getByRole("option", { name: "Banana" }));

			await expect.element(page.getByRole("listbox")).not.toBeInTheDocument();
			expect(hiddenInput().value).toBe("");
			expect(events).toEqual([]);
		});

		it("takes the root's id with a suffix when the select has no name", async () => {
			const screen = await render(SelectDemo, { rootProps: { id: "test-id" } });
			// Any type: unnamed and outside a form, the input is `type="hidden"`, which has no role.
			const input = screen.container.querySelector('input[aria-hidden="true"]');

			expect(input).toHaveAttribute("id", "test-id-hidden-input");
			expect(input).not.toHaveAttribute("name");
		});

		it("has no id when the select has a name", async () => {
			const screen = await render(SelectDemo, { rootProps: { id: "test-id", name: "country" } });
			const input = findHiddenInput(screen.container, "text");

			expect(input).toHaveAttribute("name", "country");
			expect(input).not.toHaveAttribute("id");
		});

		it("takes autoComplete, as a native select does", async () => {
			const screen = await render(SelectDemo, {
				rootProps: { name: "country", autoComplete: "country" },
				items: PLAIN_COUNTRIES,
			});
			const input = findHiddenInput(screen.container, "text");

			expect(input).toHaveAttribute("name", "country");
			expect(input).toHaveAttribute("autocomplete", "country");
		});

		it("passes the focus a form gives it to the trigger", async () => {
			const screen = await render(SelectDemo, {
				rootProps: { name: "select" },
				items: [AB[0]!],
			});

			// A browser focuses the hidden input to report its validity; no user input reaches it.
			findHiddenInput(screen.container, "text").focus();

			await expect.element(trigger()).toHaveFocus();
		});

		it("is not required while a multiple select holds a value", async () => {
			const screen = await render(SelectDemo, {
				rootProps: { multiple: true, required: true, name: "select" },
				value: ["a"],
			});

			expect(findHiddenInput(screen.container, "text")).not.toHaveAttribute("required");
		});

		it("is required while a required multiple select holds no value", async () => {
			const screen = await render(SelectDemo, {
				rootProps: { multiple: true, required: true, name: "select" },
				value: [],
			});

			expect(findHiddenInput(screen.container, "text")).toHaveAttribute("required");
		});

		it("holds an empty text, and no named inputs, for an empty multiple value", async () => {
			const screen = await render(SelectDemo, {
				rootProps: { multiple: true, name: "select" },
				items: ABC,
			});

			// No named hidden inputs for an empty selection.
			expect(screen.container.querySelectorAll('[name="select"]')).toHaveLength(0);
			// The main input holds the serialized empty value for the field.
			const mainInput = screen.container.querySelector<HTMLInputElement>(
				'input[aria-hidden="true"]',
			);
			expect(mainInput).not.toBe(null);
			expect(mainInput?.value).toBe("");
		});

		it("sits at the viewport's corner with no size while unnamed, until it fails validation", async () => {
			const screen = await render(SelectDemo, { rootProps: { required: true } });
			const input = findHiddenInput(screen.container, "text");
			expect(input.getBoundingClientRect()).toMatchObject({ top: 0, left: 0, width: 0, height: 0 });

			expect(input.checkValidity()).toBe(false);

			expect(input.getBoundingClientRect()).toMatchObject({ width: 1, height: 1 });
		});
	});

	describe("a text set from outside", () => {
		it("selects the item a text set from outside names", async () => {
			await render(SelectDemo, { form: true, rootProps: { name: "fruit" } });
			const input = hiddenInput();

			// A script or an autofill sets the value and announces it: no user input reaches it.
			input.value = "cherry";
			dispatch(input, "change");

			await expect.element(page.getByRole("combobox")).toHaveTextContent("cherry");
			expect(input.value).toBe("cherry");
		});

		it("sets back a text set from outside on a disabled select", async () => {
			await render(SelectDemo, {
				form: true,
				value: "apple",
				rootProps: { name: "fruit", disabled: true },
			});
			const input = hiddenInput();

			// A script sets the value and announces it: no user input reaches a disabled select.
			input.value = "cherry";
			dispatch(input, "change");

			expect(input.value).toBe("apple");
			await expect.element(page.getByRole("combobox")).toHaveTextContent("apple");
		});

		it("selects the item whose value autofill names", async () => {
			const screen = await render(SelectDemo, { rootProps: { name: "select" }, items: AB });
			const selectInput = findHiddenInput(screen.container, "text");
			expect(selectInput).toHaveAttribute("name", "select");

			autofill(selectInput, "b");
			await userEvent.click(trigger());

			await expect
				.element(page.getByRole("option", { name: "b" }))
				.toHaveAttribute("data-selected", "");
		});

		it("ignores autofill on a multiple select", async () => {
			const handleValueChange = vi.fn();
			const screen = await render(SelectDemo, {
				rootProps: { multiple: true, name: "select", onValueChange: handleValueChange },
				items: AB,
			});

			// Autofill writes one scalar, which can't apply to a multi-selection.
			autofill(findHiddenInput(screen.container, "text"), "b");

			expect(handleValueChange).not.toHaveBeenCalled();
		});

		it("leaves the value as it is when autofill names no item", async () => {
			const handleValueChange = vi.fn();
			const screen = await render(SelectDemo, {
				rootProps: { name: "select", defaultValue: "a", onValueChange: handleValueChange },
				items: AB,
			});

			autofill(findHiddenInput(screen.container, "text"), "not-an-option");

			await expect.element(trigger()).toHaveTextContent("a");
			expect(handleValueChange).not.toHaveBeenCalled();
		});

		it.each([
			{ name: "value", text: "CA" },
			{ name: "label (the displayed text browsers autofill)", text: "Canada" },
		])("selects an object item that autofill names by its $name", async ({ text }) => {
			const screen = await render(SelectDemo, {
				rootProps: { name: "country", itemToStringLabel: byCountry, itemToStringValue: byCode },
				items: countryItems(COUNTRIES.slice(0, 2)),
			});
			const selectInput = findHiddenInput(screen.container, "text");
			expect(selectInput).toHaveAttribute("name", "country");

			autofill(selectInput, text);
			await userEvent.click(trigger());

			await expect
				.element(page.getByRole("option", { name: "Canada" }))
				.toHaveAttribute("data-selected", "");
		});

		it("matches autofill against an item's rendered label regardless of case", async () => {
			const screen = await render(SelectDemo, {
				rootProps: { name: "country" },
				items: PLAIN_COUNTRIES,
			});

			autofill(findHiddenInput(screen.container, "text"), "canada");
			await userEvent.click(trigger());

			await expect
				.element(page.getByRole("option", { name: "Canada" }))
				.toHaveAttribute("data-selected", "");
		});

		it("matches autofill by an item's value before an earlier item's rendered label", async () => {
			const screen = await render(SelectDemo, {
				rootProps: { name: "country" },
				items: [
					{ value: "CA", label: "US" },
					{ value: "US", label: "United States" },
				],
			});

			autofill(findHiddenInput(screen.container, "text"), "US");
			await userEvent.click(trigger());

			await expect
				.element(page.getByRole("option", { name: "United States" }))
				.toHaveAttribute("data-selected", "");
			await expect
				.element(page.getByRole("option", { name: "US", exact: true }))
				.not.toHaveAttribute("data-selected");
		});

		it("matches autofill when an earlier item has no rendered label", async () => {
			const screen = await render(SelectDemo, {
				rootProps: { name: "country" },
				items: [
					{ value: "US", label: "" },
					{ value: "CA", label: "Canada" },
				],
			});

			autofill(findHiddenInput(screen.container, "text"), "Canada");
			await userEvent.click(trigger());

			await expect
				.element(page.getByRole("option", { name: "Canada" }))
				.toHaveAttribute("data-selected", "");
		});

		it("marks the field dirty and validates it after autofill selects an item", async () => {
			const validateSpy = vi.fn((value: unknown) => (value === "CA" ? null : "error"));
			const screen = await render(SelectInForm, {
				root: { validationMode: "onChange", validate: validateSpy },
				control: { name: "country" },
				items: PLAIN_COUNTRIES,
			});
			await expect.element(trigger()).not.toHaveAttribute("data-dirty");

			autofill(findHiddenInput(screen.container, "text"), "CA");

			await vi.waitFor(() => expect(validateSpy).toHaveBeenCalled());
			expect(validateSpy.mock.calls.at(-1)?.[0]).toBe("CA");
			await expect.element(trigger()).toHaveAttribute("data-dirty", "");
		});

		it("leaves the field as it is when the app cancels the autofill's change", async () => {
			const screen = await render(SelectInForm, {
				form: { errors: { country: "server error" } },
				root: { name: "country" },
				control: { onValueChange: (_value, details) => details.cancel() },
				items: PLAIN_COUNTRIES,
			});
			await expect.element(trigger()).not.toHaveAttribute("data-dirty");
			await expect.element(page.getByTestId("error")).toHaveTextContent("server error");

			autofill(findHiddenInput(screen.container, "text"), "CA");

			await expect.element(trigger()).not.toHaveAttribute("data-dirty");
			await expect.element(page.getByTestId("error")).toHaveTextContent("server error");
		});

		it.each([
			{ lockState: "readOnly", label: "inside Field", withField: true },
			{ lockState: "disabled", label: "inside Field", withField: true },
			{ lockState: "readOnly", label: "outside Field", withField: false },
			{ lockState: "disabled", label: "outside Field", withField: false },
		] as const)("ignores autofill when $lockState $label", async ({ lockState, withField }) => {
			const onValueChange = vi.fn();
			const control = {
				name: withField ? undefined : "select",
				readOnly: lockState === "readOnly",
				disabled: lockState === "disabled",
				onValueChange,
			};
			const screen = withField
				? await render(SelectInForm, {
						form: { errors: { select: "test" } },
						root: { name: "select" },
						control,
						items: AB,
					})
				: await render(SelectDemo, { rootProps: control, items: AB });
			const selectInput = findHiddenInput(screen.container, "text");
			expect(selectInput).toHaveAttribute("name", "select");
			const expectedError = withField ? "test" : undefined;
			expect(page.getByTestId("error").query()?.textContent).toBe(expectedError);

			autofill(selectInput, "b");

			expect(onValueChange).not.toHaveBeenCalled();
			expect(selectInput.value).toBe("");
			expect(page.getByTestId("error").query()?.textContent).toBe(expectedError);
		});
	});

	describe("a submission", () => {
		it("submits the text itemToStringValue gives an object value", async () => {
			const screen = await render(SelectDemo, {
				rootProps: {
					name: "country",
					defaultValue: COUNTRIES[0],
					itemToStringLabel: byCountry,
					itemToStringValue: byCode,
				},
				items: countryItems(),
			});

			expect(findHiddenInput(screen.container, "text")).toHaveValue("US");
		});

		it("submits the text itemToStringValue gives each value of a multiple select", async () => {
			const screen = await render(SelectDemo, {
				rootProps: {
					name: "countries",
					multiple: true,
					defaultValue: [COUNTRIES[0], COUNTRIES[1]],
					itemToStringLabel: byCountry,
					itemToStringValue: byCode,
				},
				items: countryItems(),
			});

			const hiddenInputs = screen.container.querySelectorAll('input[name="countries"]');
			expect(hiddenInputs).toHaveLength(2);
			expect(hiddenInputs[0]).toHaveValue("US");
			expect(hiddenInputs[1]).toHaveValue("CA");
		});

		it("calls itemToStringValue with each item, never the whole multiple value", async () => {
			// A user `itemToStringValue` written for one item throws on the whole array.
			const screen = await render(SelectDemo, {
				rootProps: {
					name: "countries",
					multiple: true,
					defaultValue: [COUNTRIES[0], COUNTRIES[1]],
					itemToStringValue: (item: { code: string }) => item.code.toUpperCase(),
				},
				items: countryItems(COUNTRIES.slice(0, 2)),
			});

			const hiddenInputs = screen.container.querySelectorAll('input[name="countries"]');
			expect(hiddenInputs).toHaveLength(2);
			expect(hiddenInputs[0]).toHaveValue("US");
			expect(hiddenInputs[1]).toHaveValue("CA");
		});

		it("submits each value of a multiple select in its own input", async () => {
			const screen = await render(SelectDemo, {
				rootProps: { multiple: true, name: "select" },
				value: ["a", "c"],
				items: ABC,
			});

			const hiddenInputs = screen.container.querySelectorAll<HTMLInputElement>('[name="select"]');
			expect(hiddenInputs).toHaveLength(2);
			expect(Array.from(hiddenInputs).map((input) => input.value)).toEqual(["a", "c"]);
		});

		it("submits a value chosen twice in a multiple select twice", async () => {
			const screen = await render(SelectDemo, {
				rootProps: { multiple: true, name: "letters" },
				value: ["a", "a"],
				items: ABC,
			});

			const inputs = screen.container.querySelectorAll<HTMLInputElement>('[name="letters"]');
			expect(Array.from(inputs).map((input) => input.value)).toEqual(["a", "a"]);
		});

		it("submits nothing of a disabled multiple select", async () => {
			const onSubmit = submitSpy("select", true);
			await render(SelectInForm, {
				native: true,
				onSubmit,
				control: { multiple: true, disabled: true, name: "select" },
				value: ["a", "c"],
				items: ABC,
			});

			await userEvent.click(page.getByRole("button", { name: "Submit" }));

			expect(onSubmit.mock.calls.length).toBe(1);
			expect(onSubmit.mock.results.at(-1)?.value).toEqual([]);
		});

		it("submits to the form `form` names from outside it", async () => {
			const onSubmit = submitSpy("country");
			await render(SelectInForm, {
				native: true,
				outside: true,
				onSubmit,
				control: { name: "country", form: "form", defaultValue: "US" },
				items: PLAIN_COUNTRIES,
			});

			await userEvent.click(page.getByRole("button", { name: "Submit" }));

			expect(onSubmit.mock.calls.length).toBe(1);
			expect(onSubmit.mock.results.at(-1)?.value).toBe("US");
		});

		it("submits a multiple value to the form `form` names from outside it", async () => {
			const onSubmit = submitSpy("countries", true);
			await render(SelectInForm, {
				native: true,
				outside: true,
				onSubmit,
				control: { multiple: true, name: "countries", form: "form" },
				value: ["US", "CA"],
				items: [...PLAIN_COUNTRIES, { value: "AU", label: "Australia" }],
			});

			await userEvent.click(page.getByRole("button", { name: "Submit" }));

			expect(onSubmit.mock.calls.length).toBe(1);
			expect(onSubmit.mock.results.at(-1)?.value).toEqual(["US", "CA"]);
		});
	});

	describe("a form reset", () => {
		it("restores defaultValue without calling onValueChange", async () => {
			const onValueChange = vi.fn();
			const screen = await render(SelectInForm, {
				native: true,
				control: { name: "letter", defaultValue: "a", onValueChange },
				items: ABC,
			});
			await userEvent.click(trigger());
			await userEvent.click(page.getByRole("option", { name: "c" }));
			await expect.element(trigger()).toHaveTextContent("c");
			onValueChange.mockClear();

			await userEvent.click(page.getByRole("button", { name: "Reset" }));

			// The restore runs a task after the reset, once the browser has reset the inputs.
			await expect.element(trigger()).toHaveTextContent("a");
			expect(screen.container.querySelector<HTMLInputElement>('input[name="letter"]')?.value).toBe(
				"a",
			);
			expect(onValueChange).not.toHaveBeenCalled();
		});

		it.each([
			{ name: "no defaultValue", defaultValue: undefined, submitted: "" },
			{ name: "a defaultValue", defaultValue: "a", submitted: "a" },
		])("submits the default as soon as the browser resets, with $name", async (row) => {
			await render(SelectInForm, {
				native: true,
				control: { name: "letter", defaultValue: row.defaultValue },
				items: ABC,
			});
			await userEvent.click(trigger());
			await userEvent.click(page.getByRole("option", { name: "c" }));
			await expect.element(trigger()).toHaveTextContent("c");
			const form = page.getByTestId("form").element() as HTMLFormElement;

			// Read before the store restores its default a task later, as a form library does.
			form.reset();

			expect(new FormData(form).get("letter")).toBe(row.submitted);
		});

		it("restores a multiple defaultValue", async () => {
			const onValueChange = vi.fn();
			const screen = await render(SelectInForm, {
				native: true,
				control: { multiple: true, name: "letters", defaultValue: ["b"], onValueChange },
				items: ABC,
			});
			const named = () => screen.container.querySelectorAll<HTMLInputElement>('[name="letters"]');
			await userEvent.click(trigger());
			await userEvent.click(page.getByRole("option", { name: "a" }));
			await expect.poll(() => named()).toHaveLength(2);
			// A multiple select stays open, and its modal backdrop covers the page.
			await userEvent.keyboard("{Escape}");
			await expect.element(page.getByRole("listbox")).not.toBeInTheDocument();
			onValueChange.mockClear();

			await userEvent.click(page.getByRole("button", { name: "Reset" }));

			await expect.poll(() => named()).toHaveLength(1);
			expect(Array.from(named()).map((input) => input.value)).toEqual(["b"]);
			expect(onValueChange).not.toHaveBeenCalled();
		});

		it("returns the field to neutral validity", async () => {
			await render(SelectInForm, {
				native: true,
				root: {
					validationMode: "onChange",
					validate: (value: unknown) => (value === "b" ? "no b" : null),
				},
				control: { defaultValue: "a" },
				items: ABC,
			});
			await userEvent.click(trigger());
			await userEvent.click(page.getByRole("option", { name: "b" }));
			await expect.element(trigger()).toHaveAttribute("aria-invalid", "true");

			await userEvent.click(page.getByRole("button", { name: "Reset" }));

			await expect.element(trigger()).toHaveTextContent("a");
			await expect.element(trigger()).not.toHaveAttribute("aria-invalid");
			await expect.element(trigger()).not.toHaveAttribute("data-invalid");
		});
	});
});
