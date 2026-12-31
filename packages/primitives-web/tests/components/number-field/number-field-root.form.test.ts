// NumberField.Root in a form: the value the hidden number input submits and its native validity
// (step, range), Form's errors and submission, values a browser's autofill sets on the hidden
// input, the focus it passes on to the visible input, and a native form reset.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import { nextTask } from "../../kit/kit-frames.js";
import NumberFieldInField from "./fixtures/number-field-in-field.svelte";
import NumberFieldInForm from "./fixtures/number-field-in-form.svelte";
import NumberFieldInSohedraForm from "./fixtures/number-field-in-sohedra-form.svelte";

/** The hidden number input named `name` (or the only one) inside `container`. */
function hiddenInput(container: ParentNode, name?: string): HTMLInputElement {
	const selector = name
		? `input[type="number"][name="${name}"]`
		: "input[aria-hidden][type=number]";
	const input = container.querySelector<HTMLInputElement>(selector);
	if (!input) {
		throw new Error("Expected a hidden number input.");
	}
	return input;
}

/**
 * Gives the hidden input `value` as a browser's autofill does. The input is visually hidden and
 * takes no real input, so the value is set and the event dispatched.
 */
function autofill(input: HTMLInputElement, value: string) {
	input.value = value;
	input.dispatchEvent(new Event("input", { bubbles: true }));
}

/** An `onsubmit` spy that returns the form's entry for `name`. */
function formDataSpy(name: string) {
	return vi.fn((event: SubmitEvent) =>
		new FormData(event.currentTarget as HTMLFormElement).get(name),
	);
}

/** The form a native-form fixture renders, for its validity. */
function formOf(screen: { getByTestId(id: string): { element(): Element } }) {
	return screen.getByTestId("form").element() as HTMLFormElement;
}

describe("NumberField.Root", () => {
	describe("native validity", () => {
		it("blocks submission when the value doesn't match the step", async () => {
			const screen = await render(NumberFieldInForm, { name: "quantity", min: 0, step: 0.1 });

			await userEvent.fill(screen.getByRole("textbox"), "0.11");

			const input = hiddenInput(document, "quantity");
			expect(input).not.toBe(null);
			expect(input.validity.stepMismatch).toBe(true);
			expect(formOf(screen).checkValidity()).toBe(false);
		});

		it("blocks submission when the value doesn't match the default step", async () => {
			const screen = await render(NumberFieldInForm, { name: "quantity", min: 0 });

			await userEvent.fill(screen.getByRole("textbox"), "0.11");

			const input = hiddenInput(document, "quantity");
			expect(input).not.toBe(null);
			expect(input.validity.stepMismatch).toBe(true);
			expect(formOf(screen).checkValidity()).toBe(false);
		});

		it('doesn\'t block submission with step="any"', async () => {
			const screen = await render(NumberFieldInForm, { name: "quantity", min: 0, step: "any" });

			await userEvent.fill(screen.getByRole("textbox"), "0.11");

			const input = hiddenInput(document, "quantity");
			expect(input).not.toBe(null);
			expect(input.validity.stepMismatch).toBe(false);
			expect(formOf(screen).checkValidity()).toBe(true);
		});

		describe("prop: allowOutOfRange", () => {
			it("lets the range overflow validity show when true", async () => {
				const screen = await render(NumberFieldInForm, {
					name: "quantity",
					max: 5,
					allowOutOfRange: true,
				});

				await userEvent.fill(screen.getByRole("textbox"), "6");

				const input = hiddenInput(document, "quantity");
				expect(input).not.toBe(null);
				expect(input.value).toBe("6");
				expect(input.validity.rangeOverflow).toBe(true);
				expect(formOf(screen).checkValidity()).toBe(false);
			});

			it("still clamps steps when true", async () => {
				const screen = await render(NumberFieldInForm, {
					full: true,
					defaultValue: 5,
					max: 5,
					allowOutOfRange: true,
					name: "quantity",
				});

				// The button is disabled at the bound, so the click skips the wait for it to be enabled.
				await userEvent.click(screen.getByRole("button", { name: "Increase" }), { force: true });

				const input = hiddenInput(document, "quantity");
				await expect.element(screen.getByRole("textbox")).toHaveValue("5");
				expect(input).not.toBe(null);
				expect(input.value).toBe("5");
				expect(input.validity.rangeOverflow).toBe(false);
				expect(formOf(screen).checkValidity()).toBe(true);
			});

			it("clamps to the range when false", async () => {
				const screen = await render(NumberFieldInForm, {
					name: "quantity",
					max: 5,
					allowOutOfRange: false,
				});

				await userEvent.fill(screen.getByRole("textbox"), "6");

				const input = hiddenInput(document, "quantity");
				expect(input).not.toBe(null);
				expect(input.value).toBe("5");
				expect(input.validity.rangeOverflow).toBe(false);
				expect(formOf(screen).checkValidity()).toBe(true);
			});
		});
	});

	describe("in a Form", () => {
		it("submits the input's value", async () => {
			const onSubmit = formDataSpy("test");
			const screen = await render(NumberFieldInSohedraForm, { onSubmit, field: { name: "test" } });
			const submit = screen.getByRole("button", { name: "Submit" });

			await userEvent.click(submit);
			expect(onSubmit.mock.results.at(-1)?.value).toBe("");

			await userEvent.fill(screen.getByRole("textbox"), "50");
			await userEvent.click(submit);
			expect(onSubmit.mock.results.at(-1)?.value).toBe("50");
		});

		it("submits the number without its format", async () => {
			const format: Intl.NumberFormatOptions = {
				style: "currency",
				currency: "EUR",
				minimumFractionDigits: 2,
				maximumFractionDigits: 2,
			};
			const onSubmit = formDataSpy("test");
			const screen = await render(NumberFieldInSohedraForm, {
				onSubmit,
				field: { name: "test" },
				defaultValue: 54.5,
				format,
				locale: "de-DE",
			});

			const expectedValue = new Intl.NumberFormat("de-DE", format).format(54.5);
			await expect.element(screen.getByRole("textbox")).toHaveValue(expectedValue);

			await userEvent.click(screen.getByRole("button", { name: "Submit" }));

			expect(onSubmit.mock.results.at(-1)?.value).toBe("54.5");
		});

		it("submits to the form that `form` names", async () => {
			const onOtherSubmit = formDataSpy("test");
			const screen = await render(NumberFieldInForm, {
				onOtherSubmit,
				form: "other",
				name: "test",
				defaultValue: 54.5,
			});

			await userEvent.click(screen.getByRole("button", { name: "Submit other" }));

			expect(onOtherSubmit.mock.results.at(-1)?.value).toBe("54.5");
		});

		it("runs native validation on submit", async () => {
			const screen = await render(NumberFieldInSohedraForm, {
				field: { name: "test" },
				full: true,
				required: true,
				errors: [{ match: "valueMissing", text: "required" }],
			});

			expect(screen.getByTestId("error").query()).toBe(null);

			await userEvent.click(screen.getByRole("button", { name: "Submit" }));

			await expect.element(screen.getByTestId("error")).toHaveTextContent("required");
		});

		it("focuses the input once the field gets an error from Form", async () => {
			const screen = await render(NumberFieldInSohedraForm, {
				serverError: "server error",
				field: { name: "quantity" },
				full: true,
				defaultValue: 1,
				errors: [{}],
			});
			expect(screen.getByTestId("error").query()).toBe(null);

			await userEvent.click(screen.getByRole("button", { name: "Submit" }));

			const input = screen.getByRole("textbox");
			await expect.element(input).toHaveFocus();
			await expect.element(input).toHaveAttribute("aria-invalid", "true");
			await expect.element(screen.getByTestId("error")).toHaveTextContent("server error");
		});

		it("clears Form's errors on change", async () => {
			const screen = await render(NumberFieldInSohedraForm, {
				formErrors: { test: "test" },
				field: { name: "test" },
				full: true,
				defaultValue: 1,
				errors: [{}],
			});
			const input = screen.getByRole("textbox");

			await expect.element(input).toHaveAttribute("aria-invalid", "true");
			await expect.element(screen.getByTestId("error")).toHaveTextContent("test");

			await userEvent.fill(input, "5");

			await expect.element(input).not.toHaveAttribute("aria-invalid");
			expect(screen.getByTestId("error").query()).toBe(null);
		});

		it("validates again right after a failed submit, on an increment press", async () => {
			const screen = await render(NumberFieldInSohedraForm, {
				field: { name: "quantity" },
				full: true,
				required: true,
				errors: [{ match: "valueMissing", text: "required" }],
			});

			await userEvent.click(screen.getByTestId("submit"));

			await expect.element(screen.getByTestId("error")).toHaveTextContent("required");
			const input = screen.getByRole("textbox");
			await expect.element(input).toHaveAttribute("aria-invalid", "true");

			await userEvent.click(screen.getByRole("button", { name: "Increase" }));

			expect(screen.getByTestId("error").query()).toBe(null);
			await expect.element(input).not.toHaveAttribute("aria-invalid");
		});
	});

	describe("autofill on the hidden input", () => {
		it("takes the browser's autofill", async () => {
			const onValueChange = vi.fn();
			const screen = await render(NumberFieldInField, {
				field: { name: "quantity" },
				onValueChange,
			});
			const input = screen.getByRole("textbox");
			const hidden = document.querySelector('input[type="number"][name="quantity"]');

			expect(hidden).not.toBe(null);
			autofill(hidden as HTMLInputElement, "42");

			expect(onValueChange.mock.calls.length).toBe(1);
			expect(onValueChange.mock.calls[0]![0]).toBe(42);
			await expect.element(input).toHaveValue("42");
		});

		it("validates the parsed number of an autofill", async () => {
			const validate = vi.fn((_value: unknown) => null);
			await render(NumberFieldInField, {
				field: { name: "quantity", validationMode: "onChange", validate },
			});
			const hidden = document.querySelector('input[type="number"][name="quantity"]');

			expect(hidden).not.toBe(null);
			autofill(hidden as HTMLInputElement, "42");

			expect(validate).toHaveBeenCalled();
			expect(validate.mock.calls.every(([value]) => value === 42)).toBe(true);
			expect(validate.mock.lastCall?.[0]).toBe(42);
		});

		it.each([
			{ lockState: "readOnly", ariaInvalid: "true" },
			{ lockState: "disabled", ariaInvalid: null },
		] as const)(
			"ignores an autofill while $lockState inside a Field",
			async ({ lockState, ariaInvalid }) => {
				const onValueChange = vi.fn();
				const screen = await render(NumberFieldInSohedraForm, {
					formErrors: { quantity: "test" },
					field: { name: "quantity" },
					defaultValue: 1,
					readOnly: lockState === "readOnly",
					disabled: lockState === "disabled",
					onValueChange,
					errors: [{}],
				});
				const input = screen.getByRole("textbox");
				const hidden = hiddenInput(document, "quantity");

				expect(hidden).not.toBe(null);
				await expect.element(screen.getByTestId("error")).toHaveTextContent("test");
				// A disabled control is not marked invalid.
				expect(input.element().getAttribute("aria-invalid")).toBe(ariaInvalid);

				autofill(hidden, "42");

				expect(onValueChange).not.toHaveBeenCalled();
				await expect.element(input).toHaveValue("1");
				await expect.element(screen.getByTestId("error")).toHaveTextContent("test");
			},
		);

		it.each([{ lockState: "readOnly" }, { lockState: "disabled" }] as const)(
			"ignores an autofill while $lockState outside a Field",
			async ({ lockState }) => {
				const onValueChange = vi.fn();
				const screen = await render(NumberFieldInField, {
					field: false,
					name: "quantity",
					defaultValue: 1,
					readOnly: lockState === "readOnly",
					disabled: lockState === "disabled",
					onValueChange,
				});
				const input = screen.getByRole("textbox");
				const hidden = hiddenInput(document, "quantity");

				expect(hidden).not.toBe(null);

				autofill(hidden, "42");

				expect(onValueChange).not.toHaveBeenCalled();
				await expect.element(input).toHaveValue("1");
			},
		);

		it("clears the value when an autofill empties the hidden input", async () => {
			const onValueChange = vi.fn();
			const screen = await render(NumberFieldInField, {
				field: false,
				defaultValue: 5,
				onValueChange,
			});

			autofill(hiddenInput(screen.container), "");

			await expect.element(screen.getByRole("textbox")).toHaveValue("");
			expect(onValueChange.mock.lastCall?.[0]).toBe(null);
		});

		it("shows an autofilled value in the visible input", async () => {
			const onValueChange = vi.fn();
			const screen = await render(NumberFieldInField, { field: false, onValueChange });

			autofill(hiddenInput(screen.container), "7");

			await expect.element(screen.getByRole("textbox")).toHaveValue("7");
			expect(onValueChange.mock.lastCall?.[0]).toBe(7);
		});

		it("validates an autofilled value even when the change is canceled", async () => {
			const validate = vi.fn((_value: unknown) => null);
			const screen = await render(NumberFieldInField, {
				field: { validate, validationMode: "onChange" },
				full: true,
				onValueChange: (_value: number | null, details: { cancel(): void }) => details.cancel(),
			});

			autofill(hiddenInput(screen.container), "7");

			await expect.element(screen.getByRole("textbox")).toHaveValue("");
			expect(validate.mock.lastCall?.[0]).toBe(7);
		});
	});

	describe("on a native form reset", () => {
		const field = {
			name: "quantity",
			validationMode: "onChange" as const,
			validate: (next: unknown) => (next === 7 ? "no sevens" : null),
		};

		it("restores defaultValue without onValueChange, and the field's validity goes neutral", async () => {
			const onValueChange = vi.fn();
			const screen = await render(NumberFieldInForm, {
				field,
				full: true,
				defaultValue: 5,
				onValueChange,
			});
			const input = screen.getByRole("textbox");

			await userEvent.fill(input, "7");
			expect(onValueChange).toHaveBeenCalledTimes(1);
			expect(hiddenInput(screen.container).value).toBe("7");
			await expect.element(screen.getByTestId("error")).toHaveTextContent("no sevens");
			await expect.element(screen.getByTestId("field")).toHaveAttribute("data-dirty");

			await userEvent.click(screen.getByRole("button", { name: "Reset" }));

			await expect.element(input).toHaveValue("5");
			expect(hiddenInput(screen.container).value).toBe("5");
			expect(onValueChange).toHaveBeenCalledTimes(1);
			expect(screen.getByTestId("error").query()).toBe(null);
			await expect.element(screen.getByTestId("field")).not.toHaveAttribute("data-dirty");
			await expect.element(input).not.toHaveAttribute("aria-invalid");
		});

		it("drops typed text the user didn't commit", async () => {
			const screen = await render(NumberFieldInForm, { field, full: true, defaultValue: 5 });
			const input = screen.getByRole("textbox");

			await userEvent.fill(input, "5.");
			await expect.element(input).toHaveValue("5.");

			await userEvent.click(screen.getByRole("button", { name: "Reset" }));

			await expect.element(input).toHaveValue("5");
		});

		it("empties a field without defaultValue", async () => {
			const screen = await render(NumberFieldInForm, { field, full: true });
			const input = screen.getByRole("textbox");

			await userEvent.click(screen.getByRole("button", { name: "Increase" }));
			await expect.element(input).toHaveValue("0");

			await userEvent.click(screen.getByRole("button", { name: "Reset" }));

			await expect.element(input).toHaveValue("");
			expect(hiddenInput(screen.container).value).toBe("");
		});

		it("keeps the value when the reset is canceled", async () => {
			const screen = await render(NumberFieldInForm, { field, full: true, defaultValue: 5 });
			const input = screen.getByRole("textbox");
			formOf(screen).addEventListener("reset", (event) => event.preventDefault());

			await userEvent.fill(input, "8");
			await userEvent.click(screen.getByRole("button", { name: "Reset" }));
			// A reset restores the default a task later; a canceled one restores nothing then.
			await nextTask();

			await expect.element(input).toHaveValue("8");
			expect(hiddenInput(screen.container).value).toBe("8");
		});
	});

	describe("focus on the hidden input", () => {
		// The hidden input is focused from a script: it is visually hidden and takes no real input.
		it("moves focus to the visible input", async () => {
			const screen = await render(NumberFieldInField, { field: false, defaultValue: 5 });

			hiddenInput(screen.container).focus();

			await expect.element(screen.getByRole("textbox")).toHaveFocus();
		});

		it("puts the caret at the end of the visible input", async () => {
			const screen = await render(NumberFieldInField, { field: false, defaultValue: 100 });
			const input = screen.getByRole("textbox");
			const element = input.element() as HTMLInputElement;
			element.setSelectionRange(0, 0);

			hiddenInput(screen.container).focus();

			await expect.element(input).toHaveFocus();
			expect(element.selectionStart).toBe(element.value.length);
			expect(element.selectionEnd).toBe(element.value.length);
		});

		it("keeps a selection the user's onfocus sets", async () => {
			const screen = await render(NumberFieldInField, {
				field: false,
				defaultValue: 100,
				input: {
					onfocus: (event: FocusEvent) => (event.currentTarget as HTMLInputElement).select(),
				},
			});
			const input = screen.getByRole("textbox");
			const element = input.element() as HTMLInputElement;

			hiddenInput(screen.container).focus();

			await expect.element(input).toHaveFocus();
			expect(element.selectionStart).toBe(0);
			expect(element.selectionEnd).toBe(element.value.length);
		});
	});
});
