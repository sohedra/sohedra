// Form's own props and its submission: errors on its fields, onFormSubmit and native submission,
// novalidate, validationMode, Enter in a field, and a reset.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import type { Form } from "#lib/components/form/index.js";

import FormDemo from "./fixtures/form-demo.svelte";
import FormFields, { type FieldSpec } from "./fixtures/form-fields.svelte";
import FormServerErrors from "./fixtures/form-server-errors.svelte";

/** The Form of `fields` with its Submit button. */
async function setup(props: Record<string, unknown>) {
	const screen = await render(FormFields, props);
	return { screen, submit: screen.getByRole("button", { name: "Submit" }) };
}

/** A field "Name" with one Field.Control and a Field.Error `name-error`. */
const nameField = (
	root: Record<string, unknown> = {},
	props: Record<string, unknown> = {},
): FieldSpec => ({
	root: { name: "name", ...root },
	label: "Name",
	controls: [{ props }],
	error: { testid: "name-error" },
});

describe("Form", () => {
	describe("errors", () => {
		it("marks the named field's control invalid and shows the error in Field.Error", async () => {
			const { screen } = await setup({
				form: { errors: { foo: "bar" } },
				fields: [{ root: { name: "foo" }, error: {} }],
			});

			await expect.element(screen.getByTestId("error")).toHaveTextContent("bar");
			await expect.element(screen.getByRole("textbox")).toHaveAttribute("aria-invalid", "true");
		});

		it("leaves the control valid when no error is given", async () => {
			const { screen } = await setup({ fields: [{ root: { name: "foo" }, error: {} }] });

			await expect.element(screen.getByRole("textbox")).not.toHaveAttribute("aria-invalid");
			expect(screen.getByTestId("error").query()).toBe(null);
		});

		it("removes each field's error once its value changes", async () => {
			const screen = await render(FormServerErrors);
			const nameError = screen.getByTestId("name-error");
			const ageError = screen.getByTestId("age-error");

			await userEvent.click(screen.getByRole("button", { name: "Submit" }));

			await expect.poll(() => nameError.query()).not.toBe(null);
			await expect.poll(() => ageError.query()).not.toBe(null);

			await userEvent.fill(screen.getByRole("textbox", { name: "Name" }), "John");
			await userEvent.fill(screen.getByRole("textbox", { name: "Age" }), "42");
			await expect.poll(() => nameError.query()).toBe(null);
			await expect.poll(() => ageError.query()).toBe(null);
		});

		it("removes the errors of every field that changes within a single commit", async () => {
			const errors = { a: "A error", b: "B error", c: "C error" };
			const fields = (checked: Record<string, boolean>): FieldSpec[] =>
				["a", "b", "c"].map((name) => ({
					root: { name },
					controls: [{ kind: "switch", props: { checked: checked[name] ?? false } }],
					error: { testid: `${name}-error` },
				}));
			const { screen } = await setup({ form: { errors }, fields: fields({}) });

			expect(screen.getByTestId("a-error").query()).not.toBe(null);
			expect(screen.getByTestId("b-error").query()).not.toBe(null);
			expect(screen.getByTestId("c-error").query()).not.toBe(null);

			// The parent checks two switches in one commit.
			await screen.rerender({ fields: fields({ a: true, b: true }) });

			await expect.poll(() => screen.getByTestId("a-error").query()).toBe(null);
			expect(screen.getByTestId("b-error").query()).toBe(null);
			expect(screen.getByTestId("c-error").query()).not.toBe(null);
		});

		it("keeps errors cleared by typing until a new errors value arrives", async () => {
			const errors = { first: "F" };
			const fields: FieldSpec[] = [{ root: { name: "first" }, label: "First", error: {} }];
			const { screen } = await setup({ fields, form: { errors, onFormSubmit: () => {} } });
			const error = screen.getByTestId("error");

			await userEvent.fill(screen.getByRole("textbox", { name: "First" }), "x");
			await expect.poll(() => error.query()).toBe(null);

			// The same object again: not a new value, the cleared error stays cleared.
			await screen.rerender({ form: { errors, onFormSubmit: () => {} } });
			expect(error.query()).toBe(null);

			await screen.rerender({ form: { errors: { first: "F" }, onFormSubmit: () => {} } });
			await expect.element(error).toHaveTextContent("F");
		});

		it("runs the field's validation on the first change after a Form error is set", async () => {
			const validateSpy = vi.fn((value: unknown) => (value === "abcd" ? "field error" : null));
			const onsubmit = (event: SubmitEvent) => {
				event.preventDefault();
				const name = new FormData(event.currentTarget as HTMLFormElement).get("name") as string;
				void screen.rerender({
					form: { onsubmit, errors: name === "abcde" ? { name: "submit error" } : {} },
				});
			};
			const { screen, submit } = await setup({
				form: { errors: {}, onsubmit },
				fields: [nameField({ validate: validateSpy })],
			});
			const input = screen.getByRole("textbox", { name: "Name" });
			const error = screen.getByTestId("name-error");

			await userEvent.click(input);
			await userEvent.keyboard("abcde");
			await userEvent.click(submit);
			await expect.poll(() => error.query()).not.toBe(null);
			await expect.element(error).toHaveTextContent("submit error");

			validateSpy.mockClear();

			await userEvent.click(input);
			// The value changes from "abcde" to "abcd".
			await userEvent.keyboard("{End}{Backspace}");
			expect(validateSpy.mock.calls.length).toBe(1);
			await expect.poll(() => error.query()).not.toBe(null);
			await expect.element(error).toHaveTextContent("field error");
		});

		it("validates on change in onChange mode while the field's invalid prop is true", async () => {
			const validateSpy = vi.fn(() => "field error");
			const { screen } = await setup({
				form: { errors: { name: "server error" } },
				fields: [nameField({ invalid: true, validate: validateSpy, validationMode: "onChange" })],
			});
			const input = screen.getByRole("textbox", { name: "Name" });
			const error = screen.getByTestId("name-error");
			await expect.element(error).toHaveTextContent("server error");

			await userEvent.click(input);
			await userEvent.keyboard("a");

			expect(validateSpy.mock.calls.length).toBe(1);
			await expect.element(error).toHaveTextContent("field error");
			await expect.element(input).toHaveAttribute("aria-invalid", "true");
		});

		it("waits for the blur in onBlur mode while the field's invalid prop is true", async () => {
			const validateSpy = vi.fn(() => "field error");
			const { screen } = await setup({
				form: { errors: { name: "server error" } },
				fields: [nameField({ invalid: true, validate: validateSpy, validationMode: "onBlur" })],
			});
			const input = screen.getByRole("textbox", { name: "Name" });
			const error = screen.getByTestId("name-error");
			await expect.element(error).toHaveTextContent("server error");

			await userEvent.click(input);
			await userEvent.keyboard("a");
			await expect.poll(() => error.query()).toBe(null);
			expect(validateSpy.mock.calls.length).toBe(0);

			await userEvent.tab();
			await expect.element(error).toHaveTextContent("field error");
			expect(validateSpy.mock.calls.length).toBe(1);
		});
	});

	describe("onFormSubmit", () => {
		it("runs once submitted, with each field's value", async () => {
			const submitSpy = vi.fn((formValues: unknown, eventDetails: Form.SubmitEventDetails) => ({
				formValues,
				eventDetails,
			}));
			const { submit } = await setup({
				form: { onFormSubmit: submitSpy },
				fields: [
					{ root: { name: "username" }, controls: [{ props: { defaultValue: "alice132" } }] },
					{
						root: { name: "quantity" },
						controls: [{ kind: "number-field", props: { defaultValue: 5 } }],
					},
				],
			});

			await userEvent.click(submit);

			expect(submitSpy.mock.calls.length).toBe(1);
			expect(submitSpy.mock.results.at(-1)?.value.formValues).toEqual({
				username: "alice132",
				quantity: 5,
			});
			expect(submitSpy.mock.results.at(-1)?.value.eventDetails.event.defaultPrevented).toBe(true);
		});

		it("does not run while the form is invalid", async () => {
			const submitSpy = vi.fn();
			const { screen, submit } = await setup({
				form: { onFormSubmit: submitSpy },
				fields: [
					{
						root: { name: "username" },
						controls: [{ props: { defaultValue: "", required: true } }],
						error: {},
					},
				],
			});
			const error = screen.getByTestId("error");
			expect(error.query()).toBe(null);

			await userEvent.click(submit);

			await expect.poll(() => error.query()).not.toBe(null);
			expect(submitSpy.mock.calls.length).toBe(0);
		});

		it("lets a valid form without onFormSubmit submit natively", async () => {
			const onWindowSubmit = vi.fn();
			const onsubmit = vi.fn();
			const { submit } = await setup({
				form: { onsubmit },
				fields: [{ root: { name: "name" }, controls: [{ props: { defaultValue: "Ada" } }] }],
				onWindowSubmit,
			});

			await userEvent.click(submit);

			expect(onsubmit).toHaveBeenCalledTimes(1);
			// Nothing prevented the native submission (the fixture's window listener stops it there).
			expect(onWindowSubmit).toHaveBeenCalledWith(true);
		});

		it("prevents the native submission when it is set, and runs after onsubmit", async () => {
			const calls: string[] = [];
			const onWindowSubmit = vi.fn();
			const { submit } = await setup({
				form: {
					onsubmit: () => calls.push("onsubmit"),
					onFormSubmit: () => calls.push("onFormSubmit"),
				},
				fields: [{ root: { name: "name" }, controls: [{ props: { defaultValue: "Ada" } }] }],
				onWindowSubmit,
			});

			await userEvent.click(submit);

			expect(calls).toEqual(["onsubmit", "onFormSubmit"]);
			expect(onWindowSubmit).toHaveBeenCalledWith(false);
		});

		it("is skipped when onsubmit calls preventSohedraHandler", async () => {
			const onFormSubmit = vi.fn();
			const { submit } = await setup({
				form: {
					onsubmit: (event: SubmitEvent & { preventSohedraHandler: () => void }) => {
						event.preventDefault();
						event.preventSohedraHandler();
					},
					onFormSubmit,
				},
				fields: [{ root: { name: "name" }, controls: [{ props: { defaultValue: "Ada" } }] }],
			});

			await userEvent.click(submit);

			expect(onFormSubmit).not.toHaveBeenCalled();
		});

		it("gets plain values, as validators do, never state proxies", async () => {
			let validatorValues: Record<string, unknown> | undefined;
			const onFormSubmit = vi.fn();
			const { submit } = await setup({
				form: { onFormSubmit },
				fields: [
					{
						root: {
							name: "name",
							validate: (_value: unknown, values: Record<string, unknown>) => {
								validatorValues = values;
								return null;
							},
						},
						controls: [{ props: { defaultValue: "Ada" } }],
					},
					{
						root: { name: "news" },
						controls: [{ kind: "switch", props: { defaultChecked: true } }],
					},
				],
			});

			await userEvent.click(submit);

			const [values, details] = onFormSubmit.mock.lastCall!;
			expect(values).toEqual({ name: "Ada", news: true });
			// A `$state` proxy can't be cloned.
			expect(structuredClone(values)).toEqual(values);
			expect(structuredClone(validatorValues)).toEqual(values);
			expect(details.reason).toBe("none");
			expect(details.event.defaultPrevented).toBe(true);

			// Mutating the received values doesn't reach the form.
			values.name = "Grace";
			await userEvent.click(submit);
			expect(onFormSubmit.mock.lastCall?.[0]).toEqual({ name: "Ada", news: true });
			expect(onFormSubmit.mock.lastCall?.[0]).not.toBe(values);
		});
	});

	describe("novalidate", () => {
		it("turns native validation off by default", async () => {
			const screen = await render(FormDemo, { "data-testid": "form" } as Form.Props);
			await expect.element(screen.getByTestId("form")).toHaveAttribute("novalidate");
		});

		it("leaves native validation on when it is false", async () => {
			const screen = await render(FormDemo, {
				novalidate: false,
				"data-testid": "form",
			} as Form.Props);
			await expect.element(screen.getByTestId("form")).not.toHaveAttribute("novalidate");
		});
	});

	describe("validationMode", () => {
		const textField = (root: Record<string, unknown> = {}): FieldSpec[] => [
			{
				root: {
					name: "name",
					validate: (value: unknown) => (value === "ab" ? "too short" : null),
					...root,
				},
				label: "Name",
				error: {},
			},
		];

		it("validates on every change in onChange mode", async () => {
			const { screen } = await setup({ form: { validationMode: "onChange" }, fields: textField() });
			const input = screen.getByRole("textbox", { name: "Name" });
			const error = screen.getByTestId("error");

			await userEvent.fill(input, "ab");
			await expect.element(error).toHaveTextContent("too short");

			await userEvent.fill(input, "abc");
			await expect.poll(() => error.query()).toBe(null);
		});

		it("validates only on blur in onBlur mode", async () => {
			const { screen } = await setup({ form: { validationMode: "onBlur" }, fields: textField() });
			const input = screen.getByRole("textbox", { name: "Name" });
			const error = screen.getByTestId("error");

			await userEvent.click(input);
			await userEvent.fill(input, "ab");
			expect(error.query()).toBe(null);

			await userEvent.tab();
			await expect.element(error).toHaveTextContent("too short");
		});

		it("gives way to a Field's own validationMode", async () => {
			const { screen } = await setup({
				form: { validationMode: "onChange" },
				fields: textField({ validationMode: "onBlur" }),
			});
			const input = screen.getByRole("textbox", { name: "Name" });
			const error = screen.getByTestId("error");

			await userEvent.click(input);
			await userEvent.fill(input, "ab");
			expect(error.query()).toBe(null);

			await userEvent.tab();
			await expect.element(error).toHaveTextContent("too short");
		});

		it("validates only on submit by default", async () => {
			const { screen, submit } = await setup({
				form: { onFormSubmit: () => {} },
				fields: textField(),
			});
			const input = screen.getByRole("textbox", { name: "Name" });
			const error = screen.getByTestId("error");

			await userEvent.click(input);
			await userEvent.fill(input, "ab");
			await userEvent.tab();
			expect(error.query()).toBe(null);

			await userEvent.click(submit);
			await expect.element(error).toHaveTextContent("too short");
		});
	});

	describe("on Enter in a field", () => {
		it("submits a valid form once, validating once", async () => {
			const validate = vi.fn(() => null);
			const onFormSubmit = vi.fn();
			const { screen } = await setup({
				form: { onFormSubmit },
				fields: [nameField({ validate }, { defaultValue: "Ada" })],
			});

			await userEvent.type(screen.getByRole("textbox", { name: "Name" }), "[Enter]");

			await expect.poll(() => onFormSubmit).toHaveBeenCalledTimes(1);
			expect(validate).toHaveBeenCalledTimes(1);
		});

		it("blocks an invalid implicit submit and shows the error", async () => {
			const onFormSubmit = vi.fn();
			const { screen } = await setup({
				form: { onFormSubmit },
				fields: [nameField({}, { required: true })],
			});
			const input = screen.getByRole("textbox", { name: "Name" });

			await userEvent.type(input, "[Enter]");

			await expect.element(screen.getByTestId("name-error")).toBeInTheDocument();
			await expect.element(input).toHaveAttribute("aria-invalid", "true");
			expect(onFormSubmit).not.toHaveBeenCalled();
		});
	});

	describe("on a reset", () => {
		it("restores defaults without onValueChange, and clears validity and form errors", async () => {
			const onValueChange = vi.fn();
			const fields: FieldSpec[] = [
				nameField({}, { defaultValue: "Ada", required: true, onValueChange }),
				{ root: { name: "email" }, label: "Email", error: { testid: "email-error" } },
			];
			const { screen, submit } = await setup({
				form: { errors: { email: "Email is already taken" } },
				fields,
				reset: true,
			});
			const name = screen.getByRole("textbox", { name: "Name" });
			const email = screen.getByRole("textbox", { name: "Email" });

			await userEvent.fill(name, "");
			onValueChange.mockClear();
			await userEvent.click(submit);
			await expect.element(name).toHaveAttribute("aria-invalid", "true");
			await expect
				.element(screen.getByTestId("email-error"))
				.toHaveTextContent("Email is already taken");

			await userEvent.click(screen.getByRole("button", { name: "Reset" }));
			// The fields follow the reset a task later.
			await expect.element(name).toHaveValue("Ada");

			expect(onValueChange).not.toHaveBeenCalled();
			await expect.element(name).not.toHaveAttribute("aria-invalid");
			await expect.element(name).not.toHaveAttribute("data-dirty");
			expect(screen.getByTestId("name-error").query()).toBe(null);
			expect(screen.getByTestId("email-error").query()).toBe(null);
			await expect.element(email).not.toHaveAttribute("aria-invalid");
		});
	});
});
