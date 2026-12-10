// Form with its fields on submit: which fields block it (async validators, unnamed and same-name
// controls) and which it leaves out as they unmount, turn disabled or sit in a disabled fieldset.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import type { Form } from "#lib/components/form/index.js";

import FormFields, { type FieldSpec } from "./fixtures/form-fields.svelte";

const preventing = () => vi.fn((event: SubmitEvent) => event.preventDefault());

/** The Form of `fields` with its Submit button. */
async function setup(props: Record<string, unknown>) {
	const screen = await render(FormFields, props);
	return { screen, submit: screen.getByRole("button", { name: "Submit" }) };
}

/** A field "Control" whose Field.Control takes `props`, alone or in a Fieldset.Root. */
const controlField = (props: Record<string, unknown>, fieldset?: Record<string, unknown>) => ({
	fieldset,
	root: { name: "control" },
	label: "Control",
	controls: [{ props: { required: true, ...props } }],
	error: {},
});

describe("Form", () => {
	describe("on submit", () => {
		it("blocks the submit while a field is invalid, and shows its error", async () => {
			const onSubmit = vi.fn();
			const { screen, submit } = await setup({
				form: { onsubmit: onSubmit },
				fields: [{ controls: [{ props: { required: true } }], error: {} }],
			});

			await userEvent.click(submit);

			await expect.element(screen.getByTestId("error")).toBeInTheDocument();
			expect(onSubmit.mock.calls.length > 0).toBe(false);
		});

		it("submits while a valid async validator is pending", async () => {
			const onSubmit = preventing();
			const validate = vi.fn(() => new Promise<null>(() => {}));
			const { submit } = await setup({
				form: { onsubmit: onSubmit },
				fields: [{ root: { validate } }],
			});

			await userEvent.click(submit);

			expect(validate).toHaveBeenCalledTimes(1);
			expect(onSubmit).toHaveBeenCalledTimes(1);
		});

		it("runs an onBlur cross-field validator again", async () => {
			const onFormSubmit = vi.fn();
			const validate = vi.fn((value: unknown, formValues: Form.Values) =>
				value !== formValues.password ? "Passwords do not match" : null,
			);
			const { screen, submit } = await setup({
				form: { onFormSubmit },
				fields: [
					{ root: { name: "password", validationMode: "onBlur" }, label: "Password" },
					{
						root: { name: "confirmPassword", validationMode: "onBlur", validate },
						label: "Confirm",
						error: { testid: "confirm-error" },
					},
				],
			});
			const password = screen.getByRole("textbox", { name: "Password" });
			const confirm = screen.getByRole("textbox", { name: "Confirm" });
			const error = screen.getByTestId("confirm-error");

			await userEvent.fill(password, "secret");
			await userEvent.fill(confirm, "typo");
			await userEvent.tab();

			await expect.element(error).toHaveTextContent("Passwords do not match");
			expect(validate).toHaveBeenCalledTimes(1);

			await userEvent.fill(password, "typo");
			// Out of the page, back past the first field: focus moves to no other control.
			await userEvent.tab({ shift: true });

			await userEvent.click(submit);

			expect(validate).toHaveBeenCalledTimes(2);
			await expect.poll(() => error.query()).toBe(null);
			expect(onFormSubmit).toHaveBeenCalledTimes(1);
		});

		it("retires a stale async validation result on the next submit", async () => {
			const onFormSubmit = vi.fn();
			const validate = vi.fn((value: unknown) =>
				Promise.resolve(value === "bad" ? "async error" : null),
			);
			const { screen, submit } = await setup({
				form: { onFormSubmit },
				fields: [
					{
						root: { name: "field", validationMode: "onSubmit", validate },
						label: "Field",
						controls: [{ props: { defaultValue: "bad" } }],
						error: {},
					},
				],
			});
			const error = screen.getByTestId("error");

			await userEvent.click(submit);

			expect(onFormSubmit).toHaveBeenCalledTimes(1);
			await expect.element(error).toHaveTextContent("async error");

			await userEvent.fill(screen.getByRole("textbox", { name: "Field" }), "good");
			await userEvent.click(submit);

			expect(onFormSubmit).toHaveBeenCalledTimes(2);
			await expect.poll(() => error.query()).toBe(null);
		});

		it.each([{ validationMode: "onBlur" as const }, { validationMode: "onChange" as const }])(
			"blocks on a resolved async error in $validationMode mode",
			async ({ validationMode }) => {
				const onFormSubmit = vi.fn();
				const validate = vi.fn((value: unknown) =>
					Promise.resolve(value === "taken" ? "Username is taken" : null),
				);
				const { screen, submit } = await setup({
					form: { onFormSubmit },
					fields: [
						{ root: { name: "username", validationMode, validate }, label: "Username", error: {} },
					],
				});
				const error = screen.getByTestId("error");

				await userEvent.fill(screen.getByRole("textbox", { name: "Username" }), "taken");
				await userEvent.tab();

				await expect.element(error).toHaveTextContent("Username is taken");

				await userEvent.click(submit);

				expect(onFormSubmit).not.toHaveBeenCalled();
				await expect.element(error).toHaveTextContent("Username is taken");
			},
		);

		it("blocks the submit while its invalid prop stays true, though validate returns null", async () => {
			const submitSpy = vi.fn();
			const validateSpy = vi.fn(() => null);
			const { screen, submit } = await setup({
				form: { onsubmit: submitSpy },
				fields: [
					{
						root: {
							name: "name",
							invalid: true,
							validate: validateSpy,
							validationMode: "onChange",
						},
						label: "Name",
						error: { testid: "name-error" },
					},
				],
			});
			const input = screen.getByRole("textbox", { name: "Name" });

			await userEvent.click(input);
			await userEvent.keyboard("o");

			expect(validateSpy.mock.calls.length).toBe(1);

			await userEvent.click(submit);

			expect(submitSpy.mock.calls.length).toBe(0);
			await expect.element(input).toHaveAttribute("aria-invalid", "true");
		});
	});

	describe("with controls registered without a name", () => {
		const unnamedSwitch: FieldSpec[] = [
			{ controls: [{ kind: "switch", props: { required: true } }], error: {} },
		];

		it("blocks the submit while the control is invalid", async () => {
			const onSubmit = preventing();
			const { screen, submit } = await setup({
				form: { onsubmit: onSubmit },
				fields: unnamedSwitch,
			});

			await userEvent.click(submit);

			await expect.element(screen.getByRole("switch")).toHaveAttribute("aria-invalid", "true");
			expect(onSubmit).not.toHaveBeenCalled();
			await expect.element(screen.getByTestId("error")).toBeInTheDocument();
		});

		it("clears the control's invalid state once it changes", async () => {
			const onSubmit = preventing();
			const { screen, submit } = await setup({
				form: { onsubmit: onSubmit },
				fields: unnamedSwitch,
			});
			const switchControl = screen.getByRole("switch");

			await userEvent.click(submit);

			await expect.element(switchControl).toHaveAttribute("aria-invalid", "true");
			expect(onSubmit).not.toHaveBeenCalled();
			await expect.element(screen.getByTestId("error")).toBeInTheDocument();

			await userEvent.click(switchControl);

			await expect.element(switchControl).not.toHaveAttribute("aria-invalid");
			expect(screen.getByTestId("error").query()).toBe(null);

			await userEvent.click(submit);

			expect(onSubmit).toHaveBeenCalledTimes(1);
		});

		it("keeps the validity of two fields of one name apart", async () => {
			const onSubmit = preventing();
			const { screen, submit } = await setup({
				form: { onsubmit: onSubmit },
				fields: [
					{
						root: { name: "shared" },
						controls: [{ kind: "switch", props: { required: true, "data-testid": "first" } }],
						error: { testid: "first-error" },
					},
					{
						root: { name: "shared" },
						controls: [
							{
								kind: "switch",
								props: { required: true, defaultChecked: true, "data-testid": "second" },
							},
						],
						error: { testid: "second-error" },
					},
				],
			});

			await userEvent.click(submit);

			await expect.element(screen.getByTestId("first")).toHaveAttribute("aria-invalid", "true");
			expect(onSubmit).not.toHaveBeenCalled();
			await expect.element(screen.getByTestId("first-error")).toBeInTheDocument();
			await expect.element(screen.getByTestId("second")).not.toHaveAttribute("aria-invalid");
			expect(screen.getByTestId("second-error").query()).toBe(null);
		});

		it("drops the earlier control's registration when another control takes over", async () => {
			const onSubmit = preventing();
			const { screen, submit } = await setup({
				form: { onsubmit: onSubmit },
				fields: [
					{
						controls: [
							{ kind: "switch", props: { required: true, "data-testid": "first" } },
							{
								kind: "switch",
								props: { required: true, defaultChecked: true, "data-testid": "second" },
							},
						],
						error: {},
					},
				],
			});

			await userEvent.click(submit);

			expect(onSubmit).toHaveBeenCalledTimes(1);
			expect(screen.getByTestId("error").query()).toBe(null);
			await expect.element(screen.getByTestId("first")).not.toHaveAttribute("aria-invalid");
			await expect.element(screen.getByTestId("second")).not.toHaveAttribute("aria-invalid");
		});
	});

	describe("as fields unmount or turn disabled", () => {
		it("leaves an unmounted field out", async () => {
			const submitSpy = preventing();
			const name: FieldSpec = {
				key: "name",
				root: { name: "name" },
				controls: [{ props: { defaultValue: "Alice" } }],
			};
			const email: FieldSpec = {
				key: "email",
				root: { name: "email" },
				label: "Email",
				controls: [{ props: { defaultValue: "", required: true } }],
			};
			const { screen, submit } = await setup({
				form: { onsubmit: submitSpy },
				fields: [name, email],
			});

			await userEvent.click(submit);
			await expect
				.element(screen.getByRole("textbox", { name: "Email" }))
				.toHaveAttribute("aria-invalid", "true");
			expect(submitSpy.mock.calls.length).toBe(0);

			await screen.rerender({ fields: [name] });
			await userEvent.click(submit);
			expect(submitSpy.mock.calls.length).toBe(1);
		});

		it("leaves a field in a disabled Fieldset out of validation and the values", async () => {
			const handleSubmit = vi.fn();
			const { screen, submit } = await setup({
				form: { onFormSubmit: handleSubmit },
				fields: [
					{
						fieldset: { disabled: true },
						root: { name: "disabled" },
						label: "Disabled",
						controls: [{ props: { required: true } }],
					},
					{ root: { name: "enabled" }, controls: [{ props: { defaultValue: "sent" } }] },
				],
			});

			await userEvent.click(submit);

			expect(handleSubmit).toHaveBeenCalledTimes(1);
			expect(handleSubmit.mock.lastCall?.[0]).toEqual({ enabled: "sent" });
			await expect
				.element(screen.getByRole("textbox", { name: "Disabled" }))
				.not.toHaveAttribute("aria-invalid");
		});

		it("clears a field's invalid state while its Fieldset is disabled", async () => {
			const handleSubmit = vi.fn();
			const { screen, submit } = await setup({
				form: { onFormSubmit: handleSubmit },
				fields: [controlField({}, { disabled: false })],
			});
			const control = screen.getByRole("textbox", { name: "Control" });
			const error = screen.getByTestId("error");

			await userEvent.click(submit);

			await expect.element(control).toHaveAttribute("aria-invalid", "true");
			expect(handleSubmit).not.toHaveBeenCalled();
			await expect.element(error).toBeInTheDocument();

			await screen.rerender({ fields: [controlField({}, { disabled: true })] });

			await expect.element(control).toBeDisabled();
			await expect.element(control).not.toHaveAttribute("aria-invalid");
			expect(error.query()).toBe(null);

			await userEvent.click(submit);

			expect(handleSubmit).toHaveBeenCalledTimes(1);
			expect(handleSubmit.mock.lastCall?.[0]).toEqual({});

			await screen.rerender({ fields: [controlField({}, { disabled: false })] });
			await userEvent.click(submit);

			await expect.element(control).toHaveAttribute("aria-invalid", "true");
			expect(handleSubmit).toHaveBeenCalledTimes(1);
			await expect.element(error).toBeInTheDocument();
		});

		it("clears a control's invalid attributes once it is disabled", async () => {
			const handleSubmit = vi.fn();
			const { screen, submit } = await setup({
				form: { onFormSubmit: handleSubmit },
				fields: [controlField({ disabled: false })],
			});
			const control = screen.getByRole("textbox", { name: "Control" });

			await userEvent.click(submit);

			await expect.element(control).toHaveAttribute("aria-invalid", "true");

			await screen.rerender({ fields: [controlField({ disabled: true })] });

			await expect.element(control).toBeDisabled();
			await expect.element(control).not.toHaveAttribute("aria-invalid");

			await userEvent.click(submit);

			expect(handleSubmit).toHaveBeenCalledTimes(1);
			expect(handleSubmit.mock.lastCall?.[0]).toEqual({});
		});

		it("registers a control again once it is enabled again", async () => {
			const handleSubmit = vi.fn();
			const { screen, submit } = await setup({
				form: { onFormSubmit: handleSubmit },
				fields: [controlField({ disabled: false })],
			});
			const control = screen.getByRole("textbox", { name: "Control" });

			await userEvent.click(submit);

			await expect.element(control).toHaveAttribute("aria-invalid", "true");
			expect(handleSubmit).not.toHaveBeenCalled();

			await screen.rerender({ fields: [controlField({ disabled: true })] });
			await userEvent.click(submit);

			expect(handleSubmit).toHaveBeenCalledTimes(1);
			expect(handleSubmit.mock.lastCall?.[0]).toEqual({});

			await screen.rerender({ fields: [controlField({ disabled: false })] });
			await userEvent.click(submit);

			await expect.element(control).toHaveAttribute("aria-invalid", "true");
			expect(handleSubmit).toHaveBeenCalledTimes(1);

			await userEvent.type(control, "sent");
			await userEvent.click(submit);

			expect(handleSubmit).toHaveBeenCalledTimes(2);
			expect(handleSubmit.mock.lastCall?.[0]).toEqual({ control: "sent" });
		});
	});

	// The browser bars the inputs inside a disabled native `<fieldset>`, so a submit neither
	// validates its fields nor sends their values.
	describe("in a native <fieldset disabled>", () => {
		const fields = (disabled: boolean): FieldSpec[] => [
			{
				nativeFieldset: { disabled },
				root: { name: "text" },
				label: "Text",
				controls: [{ props: { required: true, defaultValue: "" } }],
				error: { testid: "text-error", match: "valueMissing" },
			},
			{
				nativeFieldset: { disabled },
				root: { name: "toggle" },
				label: "Toggle",
				controls: [{ kind: "switch", props: { required: true, value: "on" } }],
			},
		];

		it("submits without validating the fields inside it", async () => {
			const onFormSubmit = vi.fn();
			const { screen, submit } = await setup({ form: { onFormSubmit }, fields: fields(true) });

			await userEvent.click(submit);

			await expect.poll(() => onFormSubmit.mock.calls.length).toBe(1);
			// Validation would mark each field valid or invalid.
			expect(screen.container.querySelector("[data-valid], [data-invalid]")).toBeNull();
			expect(screen.container.querySelector('[data-testid="text-error"]')).toBeNull();
		});

		it("leaves the fields inside it out of the submitted values", async () => {
			const onFormSubmit = vi.fn();
			const { submit } = await setup({ form: { onFormSubmit }, fields: fields(true) });

			await userEvent.click(submit);

			await expect.poll(() => onFormSubmit.mock.calls.length).toBe(1);
			expect(onFormSubmit.mock.calls[0]![0]).toEqual({});
		});

		it("validates and sends the same fields once the fieldset is enabled", async () => {
			const onFormSubmit = vi.fn();
			const { screen, submit } = await setup({ form: { onFormSubmit }, fields: fields(false) });

			await userEvent.click(submit);

			await expect.element(screen.getByTestId("text-error")).toBeInTheDocument();
			expect(onFormSubmit).not.toHaveBeenCalled();
		});
	});
});
