// NumberField.Root in a Field: the field's state attributes on the input, validation in each mode
// with the number the field holds, disabled from the Field, the label and description links, and
// the text a blur that commits nothing leaves inside and outside a Field.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import { tabAway } from "../../kit/kit-keyboard.js";
import NumberFieldDemo from "./fixtures/number-field-demo.svelte";
import NumberFieldInField from "./fixtures/number-field-in-field.svelte";
import NumberFieldInFieldset from "./fixtures/number-field-in-fieldset.svelte";
import NumberFieldInForm from "./fixtures/number-field-in-form.svelte";
import NumberFieldInSohedraForm from "./fixtures/number-field-in-sohedra-form.svelte";

/** Renders the demo, outside a Field, and returns its input. */
async function setup(props: Record<string, unknown> = {}) {
	const screen = await render(NumberFieldDemo, props);
	return { screen, input: screen.getByRole("textbox") };
}

describe("NumberField.Root", () => {
	describe("in a Field", () => {
		it("shows data-touched once the input is focused and blurred", async () => {
			const screen = await render(NumberFieldInField);
			const input = screen.getByRole("textbox");

			await userEvent.click(input);
			await tabAway();

			await expect.element(input).toHaveAttribute("data-touched", "");
		});

		it("shows data-dirty once the value changes", async () => {
			const screen = await render(NumberFieldInField);
			const input = screen.getByRole("textbox");

			await expect.element(input).not.toHaveAttribute("data-dirty");

			await userEvent.fill(input, "1");

			await expect.element(input).toHaveAttribute("data-dirty", "");
		});

		describe("data-filled", () => {
			it("shows while the input holds a value", async () => {
				const screen = await render(NumberFieldInField);
				const input = screen.getByRole("textbox");

				await expect.element(input).not.toHaveAttribute("data-filled");

				await userEvent.fill(input, "1");

				await expect.element(input).toHaveAttribute("data-filled", "");

				await userEvent.fill(input, "");

				await expect.element(input).not.toHaveAttribute("data-filled");
			});

			it("shows from the start for a field that starts with a value", async () => {
				const screen = await render(NumberFieldInField, { defaultValue: 1 });
				const input = screen.getByRole("textbox");

				await expect.element(input).toHaveAttribute("data-filled");

				await userEvent.fill(input, "");

				await expect.element(input).not.toHaveAttribute("data-filled");
			});
		});

		it("shows data-focused while the input is focused", async () => {
			const screen = await render(NumberFieldInField);
			const input = screen.getByRole("textbox");

			await expect.element(input).not.toHaveAttribute("data-focused");

			await userEvent.click(input);

			await expect.element(input).toHaveAttribute("data-focused", "");

			await tabAway();

			await expect.element(input).not.toHaveAttribute("data-focused");
		});

		it("shows data-focused on every focus", async () => {
			const screen = await render(NumberFieldInField);
			const input = screen.getByRole("textbox");

			await userEvent.click(input);
			await expect.element(input).toHaveAttribute("data-focused", "");

			await tabAway();
			await expect.element(input).not.toHaveAttribute("data-focused");

			await userEvent.click(input);
			await expect.element(input).toHaveAttribute("data-focused", "");
		});

		describe("data-focused without a blur event", () => {
			it("goes once the focused input becomes disabled", async () => {
				const screen = await render(NumberFieldInField);
				const input = screen.getByRole("textbox");
				await userEvent.click(input);

				await expect.element(screen.getByTestId("root")).toHaveAttribute("data-focused", "");

				await screen.rerender({ disabled: true });

				await expect.element(screen.getByTestId("root")).not.toHaveAttribute("data-focused");
				await expect.element(input).not.toHaveAttribute("data-focused");
			});

			it("goes once the focused input unmounts", async () => {
				const screen = await render(NumberFieldInField);
				await userEvent.click(screen.getByRole("textbox"));

				await expect.element(screen.getByTestId("root")).toHaveAttribute("data-focused", "");

				await screen.rerender({ mounted: false });

				await expect.element(screen.getByTestId("root")).not.toHaveAttribute("data-focused");
			});
		});

		it("runs the field's validate on blur in onBlur mode", async () => {
			const screen = await render(NumberFieldInField, {
				field: { validationMode: "onBlur", validate: () => "error" },
				errors: [{}],
			});
			const input = screen.getByRole("textbox");

			await expect.element(input).not.toHaveAttribute("aria-invalid");

			await userEvent.click(input);
			await tabAway();

			await expect.element(input).toHaveAttribute("aria-invalid", "true");
		});

		describe("validationMode", () => {
			it("validates on submit in onSubmit mode, then on each change", async () => {
				const screen = await render(NumberFieldInSohedraForm, {
					field: { validate: (value: unknown) => (value === 1 ? "custom error" : null) },
					required: true,
					"data-testid": "root",
					errors: [{ match: "valueMissing", text: "valueMissing error" }, { match: "customError" }],
				});
				const input = screen.getByRole("textbox");
				const root = screen.getByTestId("root");
				const error = screen.getByTestId("error");
				await expect.element(input).not.toHaveAttribute("aria-invalid");

				await userEvent.fill(input, "1");
				await tabAway();
				await expect.element(input).not.toHaveAttribute("aria-invalid");
				expect(error.query()).toBe(null);

				await userEvent.fill(input, "");
				await tabAway();
				await expect.element(input).not.toHaveAttribute("aria-invalid");
				expect(error.query()).toBe(null);

				await userEvent.click(screen.getByRole("button", { name: "Submit" }));
				await expect.element(input).toHaveAttribute("aria-invalid", "true");
				await expect.element(error).toHaveTextContent("valueMissing error");
				await expect.element(root).toHaveAttribute("data-invalid");
				await expect.element(input).toHaveAttribute("data-invalid");

				await userEvent.fill(input, "2");
				await expect.element(input).not.toHaveAttribute("aria-invalid");
				expect(error.query()).toBe(null);
				await expect.element(root).not.toHaveAttribute("data-invalid");
				await expect.element(input).not.toHaveAttribute("data-invalid");
				await expect.element(root).toHaveAttribute("data-valid");
				await expect.element(input).toHaveAttribute("data-valid");
				// An invalid value again
				await userEvent.fill(input, "1");
				await expect.element(input).toHaveAttribute("aria-invalid", "true");
				await expect.element(error).toHaveTextContent("custom error");

				await userEvent.fill(input, "3");
				await expect.element(input).not.toHaveAttribute("aria-invalid");
				expect(error.query()).toBe(null);

				await userEvent.fill(input, "");
				await expect.element(input).toHaveAttribute("aria-invalid", "true");
				await expect.element(error).toHaveTextContent("valueMissing error");
			});

			it("validates on each change in onChange mode", async () => {
				const screen = await render(NumberFieldInField, {
					field: {
						validationMode: "onChange",
						validate: (value: unknown) => (value === 1 ? "error" : null),
					},
				});
				const input = screen.getByRole("textbox");

				await expect.element(input).not.toHaveAttribute("aria-invalid");

				await userEvent.fill(input, "1");

				await expect.element(input).toHaveAttribute("aria-invalid", "true");
			});

			it("validates again when the controlled value changes from outside", async () => {
				const validateSpy = vi.fn((value: unknown) =>
					(value as number | null) === 5 ? "error" : null,
				);
				const screen = await render(NumberFieldInField, {
					field: { validationMode: "onChange", validate: validateSpy, name: "quantity" },
					value: null,
					external: 5,
					buttonText: "Set externally",
				});
				const input = screen.getByRole("textbox");

				await expect.element(input).not.toHaveAttribute("aria-invalid");
				const initialCallCount = validateSpy.mock.calls.length;

				await userEvent.click(screen.getByRole("button", { name: "Set externally" }));

				expect(validateSpy.mock.calls.length).toBe(initialCallCount + 1);
				expect(validateSpy.mock.lastCall?.[0]).toBe(5);
				await expect.element(input).toHaveAttribute("aria-invalid", "true");
			});

			it("validates on blur in onBlur mode, then again on each change", async () => {
				const screen = await render(NumberFieldInField, {
					field: {
						validationMode: "onBlur",
						validate: (value: unknown) => (value === 1 ? "error" : null),
					},
					required: true,
					errors: [{}],
				});
				const input = screen.getByRole("textbox");
				await expect.element(input).not.toHaveAttribute("aria-invalid");

				await userEvent.fill(input, "1");
				await expect.element(input).not.toHaveAttribute("aria-invalid");
				await tabAway();
				await expect.element(input).toHaveAttribute("aria-invalid", "true");
				// validated again on change
				await userEvent.fill(input, "2");
				await expect.element(input).not.toHaveAttribute("aria-invalid");
				expect(screen.getByTestId("error").query()).toBe(null);
			});
		});

		it("blocks a Form's submission while the value doesn't match the step", async () => {
			const handleSubmit = vi.fn();
			const screen = await render(NumberFieldInSohedraForm, {
				onFormSubmit: handleSubmit,
				field: { name: "quantity" },
				defaultValue: 0,
				min: 0,
				step: 0.1,
				errors: [{ match: "stepMismatch", text: "step mismatch" }],
			});
			const input = screen.getByRole("textbox");
			const submit = screen.getByRole("button", { name: "Submit" });

			expect(screen.getByTestId("error").query()).toBe(null);

			await userEvent.fill(input, "0.11");
			await userEvent.click(submit);

			expect(handleSubmit.mock.calls.length).toBe(0);
			await expect.element(screen.getByTestId("error")).toHaveTextContent("step mismatch");

			await userEvent.fill(input, "0.1");
			await userEvent.click(submit);

			expect(handleSubmit.mock.calls.length).toBe(1);
			expect(handleSubmit.mock.calls[0]![0].quantity).toBe(0.1);
		});

		it("disables the input when the Field is disabled", async () => {
			const screen = await render(NumberFieldInField, { field: { disabled: true } });
			await expect.element(screen.getByRole("textbox")).toHaveAttribute("disabled", "");
		});

		it("leaves the input enabled when the Field isn't disabled", async () => {
			const screen = await render(NumberFieldInField, { field: { disabled: false } });
			await expect.element(screen.getByRole("textbox")).not.toHaveAttribute("disabled");
		});

		it("validates the latest value on blur in onBlur mode", async () => {
			const validate = vi.fn(() => "error");
			const screen = await render(NumberFieldInSohedraForm, {
				field: { validationMode: "onBlur", validate, name: "quantity" },
				defaultValue: undefined,
			});
			const input = screen.getByRole("textbox");

			await userEvent.fill(input, "1");
			await tabAway();

			expect(validate.mock.calls.length).toBe(1);
			expect(validate.mock.calls[0]).toEqual([1, { quantity: 1 }]);
		});

		it("validates the clamped value on blur in onBlur mode", async () => {
			const validate = vi.fn(() => null);
			const screen = await render(NumberFieldInSohedraForm, {
				field: { validationMode: "onBlur", validate, name: "quantity" },
				max: 10,
			});
			const input = screen.getByRole("textbox");

			await userEvent.fill(input, "1000");
			await tabAway();

			expect(validate.mock.calls.length).toBe(1);
			expect(validate.mock.calls[0]).toEqual([10, { quantity: 10 }]);
			await expect.element(input).toHaveValue("10");
		});

		it("validates an outside change after a blur that clamps back to the current value", async () => {
			const validate = (value: unknown) => (value === 5 ? "error" : null);
			const screen = await render(NumberFieldInField, {
				inForm: true,
				field: { validationMode: "onBlur", validate, name: "quantity" },
				value: 5,
				max: 5,
				external: 3,
				buttonText: "external",
			});
			const input = screen.getByRole("textbox");

			// A blur after typing a value that clamps back to the current value (5) commits an
			// error, but the stored value is unchanged, so no value change follows it.
			await userEvent.fill(input, "9");
			await tabAway();
			await expect.element(input).toHaveValue("5");
			await expect.element(input).toHaveAttribute("aria-invalid", "true");

			// The next change from outside is validated and clears the error rather than being
			// swallowed.
			await userEvent.click(screen.getByRole("button", { name: "external" }));
			await expect.element(input).not.toHaveAttribute("aria-invalid");
		});

		it("is labelled by Field.Label", async () => {
			const screen = await render(NumberFieldInField, { label: true });

			await expect
				.element(screen.getByTestId("label"))
				.toHaveAttribute("for", screen.getByRole("textbox").element().id);
		});

		it("names Field.Label in aria-labelledby", async () => {
			const screen = await render(NumberFieldInField, { label: true });

			await expect
				.element(screen.getByRole("textbox"))
				.toHaveAttribute("aria-labelledby", screen.getByTestId("label").element().id);
		});

		it("is described by Field.Description after its own aria-describedby", async () => {
			const screen = await render(NumberFieldInField, {
				input: { "aria-describedby": "external-description" },
				description: true,
			});

			await expect
				.element(screen.getByRole("textbox"))
				.toHaveAttribute(
					"aria-describedby",
					`external-description ${screen.getByTestId("description").element().id}`,
				);
		});
	});

	describe("a blur that commits nothing", () => {
		const cancel = (_value: number | null, details: { cancel(): void }) => details.cancel();
		const inField = { name: "quantity" };

		// Inside a Field, the blur renders the root again (touched, focused), which shows the
		// formatted value again. Outside a Field nothing does, so text that didn't commit stays.
		it("shows the value again inside a Field when the text doesn't parse", async () => {
			const screen = await render(NumberFieldInForm, { field: inField, defaultValue: 5 });
			const input = screen.getByRole("textbox");

			await userEvent.fill(input, "-");
			await expect.element(input).toHaveValue("-");
			await tabAway();

			await expect.element(input).toHaveValue("5");
		});

		it("shows the value again inside a Field when the blur's change is canceled", async () => {
			const screen = await render(NumberFieldInForm, {
				field: inField,
				defaultValue: 0,
				onValueChange: cancel,
			});
			const input = screen.getByRole("textbox");

			await userEvent.fill(input, "1.239");
			await expect.element(input).toHaveValue("1.239");
			await tabAway();

			await expect.element(input).toHaveValue("0");
		});

		it("keeps the text outside a Field", async () => {
			const { input } = await setup({ defaultValue: 5 });

			await userEvent.fill(input, "-");
			await tabAway();

			await expect.element(input).toHaveValue("-");
		});

		it("keeps the text outside a Field when the blur's change is canceled", async () => {
			const { input } = await setup({ defaultValue: 0, onValueChange: cancel });

			await userEvent.fill(input, "1.239");
			await tabAway();

			await expect.element(input).toHaveValue("1.239");
		});

		it("ignores an input event that leaves the text as it was", async () => {
			const onValueChange = vi.fn();
			const onValueCommitted = vi.fn();
			const { input } = await setup({ value: 5, onValueChange, onValueCommitted });

			await userEvent.fill(input, "5");
			await tabAway();

			expect(onValueChange).not.toHaveBeenCalled();
			expect(onValueCommitted).not.toHaveBeenCalled();
		});
	});
});

describe("NumberField.Root in a Fieldset", () => {
	it("is disabled in a disabled Fieldset, outside a Field", async () => {
		const screen = await render(NumberFieldInFieldset, { disabled: true });
		const input = screen.getByRole("textbox");

		await expect.element(screen.getByTestId("group")).toHaveAttribute("data-disabled");
		await expect.element(input).toHaveAttribute("data-disabled");
		await expect.element(input).toHaveAttribute("disabled");

		await userEvent.click(screen.getByRole("button", { name: "Increase" }), { force: true });

		await expect.element(input).toHaveValue("5");
	});

	it("stays enabled in an enabled Fieldset", async () => {
		const screen = await render(NumberFieldInFieldset, { disabled: false });
		const input = screen.getByRole("textbox");

		await expect.element(input).not.toHaveAttribute("data-disabled");

		await userEvent.click(screen.getByRole("button", { name: "Increase" }));

		await expect.element(input).toHaveValue("6");
	});
});
