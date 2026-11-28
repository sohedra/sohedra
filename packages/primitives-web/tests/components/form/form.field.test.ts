// Form with its fields on submit: blocked invalid submits, the first invalid field's focus,
// async validators, and registration as fields mount, unmount, rename and turn disabled.
import { describe, expect, it, vi } from "vitest";

import type { Form } from "#lib/components/form/index.js";

import { createRenderer, fireEvent, screen, waitFor } from "../../shim/index.js";
import { blur, change, flushMicrotasks, focus } from "../field/field-test-utils.js";
import FormFields, { type FieldSpec } from "./fixtures/form-fields.svelte";

const preventing = () => vi.fn((event: SubmitEvent) => event.preventDefault());
const submitButton = () => screen.getByRole("button", { name: "Submit" });

describe("<Form />", () => {
	const { render } = createRenderer();

	it("does not submit if there are errors", async () => {
		const onSubmit = vi.fn();
		const { user } = await render(FormFields, {
			form: { onsubmit: onSubmit },
			fields: [{ controls: [{ props: { required: true } }], error: {} }],
		});

		await user.click(submitButton());

		expect(screen.getByTestId("error")).toBeInTheDocument();
		expect(onSubmit.mock.calls.length > 0).toBe(false);
	});

	it("blocks submit and focuses the first invalid field across custom and native validation", async () => {
		const onFormSubmit = vi.fn();
		const select = vi.spyOn(HTMLInputElement.prototype, "select");

		try {
			const { user } = await render(FormFields, {
				form: { onFormSubmit },
				fields: [
					{
						root: { name: "custom", validate: () => "custom error" },
						controls: [{ props: { "data-testid": "custom" } }],
					},
					{
						root: { name: "native" },
						controls: [{ props: { "data-testid": "native", required: true } }],
					},
				],
			});

			await user.click(submitButton());

			expect(onFormSubmit).not.toHaveBeenCalled();
			expect(screen.getByTestId("custom")).toHaveFocus();
			expect(select).toHaveBeenCalledTimes(1);
		} finally {
			select.mockRestore();
		}
	});

	it("submits when a valid async validator is pending", async () => {
		const onSubmit = preventing();
		const validate = vi.fn(() => new Promise<null>(() => {}));

		await render(FormFields, {
			form: { onsubmit: onSubmit },
			fields: [{ root: { validate } }],
		});

		fireEvent.click(submitButton());

		expect(validate).toHaveBeenCalledTimes(1);
		expect(onSubmit).toHaveBeenCalledTimes(1);
	});

	it("re-runs an onBlur cross-field validator on submit", async () => {
		const onFormSubmit = vi.fn();
		const validate = vi.fn((value: unknown, formValues: Form.Values) =>
			value !== formValues.password ? "Passwords do not match" : null,
		);

		await render(FormFields, {
			form: { onFormSubmit },
			fields: [
				{
					root: { name: "password", validationMode: "onBlur" },
					controls: [{ props: { "data-testid": "password" } }],
				},
				{
					root: { name: "confirmPassword", validationMode: "onBlur", validate },
					controls: [{ props: { "data-testid": "confirm" } }],
					error: { testid: "confirm-error" },
				},
			],
		});

		const password = screen.getByTestId("password");
		const confirm = screen.getByTestId("confirm");

		change(password, "secret");
		change(confirm, "typo");
		focus(confirm);
		blur(confirm);

		expect(validate).toHaveBeenCalledTimes(1);
		expect(screen.getByTestId("confirm-error")).toHaveTextContent("Passwords do not match");

		change(password, "typo");
		focus(password);
		blur(password);

		fireEvent.click(submitButton());

		expect(validate).toHaveBeenCalledTimes(2);
		expect(screen.queryByTestId("confirm-error")).toBe(null);
		expect(onFormSubmit).toHaveBeenCalledTimes(1);
	});

	it("retires a stale async validation result on the next submit", async () => {
		const onFormSubmit = vi.fn();
		const validate = vi.fn((value: unknown) =>
			Promise.resolve(value === "bad" ? "async error" : null),
		);

		await render(FormFields, {
			form: { onFormSubmit },
			fields: [
				{
					root: { name: "field", validationMode: "onSubmit", validate },
					controls: [{ props: { "data-testid": "control", defaultValue: "bad" } }],
					error: {},
				},
			],
		});

		const control = screen.getByTestId("control");

		fireEvent.click(submitButton());

		expect(onFormSubmit).toHaveBeenCalledTimes(1);

		await flushMicrotasks();

		await waitFor(() => {
			expect(screen.getByTestId("error")).toHaveTextContent("async error");
		});

		change(control, "good");
		fireEvent.click(submitButton());

		expect(onFormSubmit).toHaveBeenCalledTimes(2);

		expect(screen.queryByTestId("error")).toBe(null);

		await flushMicrotasks();
	});

	it.each([{ validationMode: "onBlur" as const }, { validationMode: "onChange" as const }])(
		"blocks submission on a resolved async error in $validationMode mode",
		async ({ validationMode }) => {
			const onFormSubmit = vi.fn();
			const validate = vi.fn((value: unknown) =>
				Promise.resolve(value === "taken" ? "Username is taken" : null),
			);

			await render(FormFields, {
				form: { onFormSubmit },
				fields: [
					{
						root: { name: "username", validationMode, validate },
						controls: [{ props: { "data-testid": "control" } }],
						error: {},
					},
				],
			});

			const control = screen.getByTestId("control");

			change(control, "taken");
			focus(control);
			blur(control);
			await flushMicrotasks();

			await waitFor(() => {
				expect(screen.getByTestId("error")).toHaveTextContent("Username is taken");
			});

			fireEvent.click(submitButton());

			expect(onFormSubmit).not.toHaveBeenCalled();
			expect(screen.getByTestId("error")).toHaveTextContent("Username is taken");

			await flushMicrotasks();
		},
	);

	it("does not submit if an unnamed registered field control is invalid", async () => {
		const onSubmit = preventing();

		const { user } = await render(FormFields, {
			form: { onsubmit: onSubmit },
			fields: [
				{
					controls: [{ kind: "switch", props: { required: true } }],
					error: {},
				},
			],
		});

		await user.click(submitButton());

		expect(onSubmit).not.toHaveBeenCalled();
		expect(screen.getByRole("switch")).toHaveAttribute("aria-invalid", "true");
		expect(screen.getByTestId("error")).toBeInTheDocument();
	});

	it("clears invalid state for an unnamed registered field control on change", async () => {
		const onSubmit = preventing();

		const { user } = await render(FormFields, {
			form: { onsubmit: onSubmit },
			fields: [
				{
					controls: [{ kind: "switch", props: { required: true } }],
					error: {},
				},
			],
		});

		const switchControl = screen.getByRole("switch");

		await user.click(submitButton());

		expect(onSubmit).not.toHaveBeenCalled();
		expect(switchControl).toHaveAttribute("aria-invalid", "true");
		expect(screen.getByTestId("error")).toBeInTheDocument();

		await user.click(switchControl);

		expect(switchControl).not.toHaveAttribute("aria-invalid");
		expect(screen.queryByTestId("error")).toBe(null);

		await user.click(submitButton());

		expect(onSubmit).toHaveBeenCalledTimes(1);
	});

	it("keeps same-name field validity scoped on submit", async () => {
		const onSubmit = preventing();

		const { user } = await render(FormFields, {
			form: { onsubmit: onSubmit },
			fields: [
				{
					root: { name: "shared" },
					controls: [
						{
							kind: "switch",
							props: { required: true, "data-testid": "first" },
						},
					],
					error: { testid: "first-error" },
				},
				{
					root: { name: "shared" },
					controls: [
						{
							kind: "switch",
							props: {
								required: true,
								defaultChecked: true,
								"data-testid": "second",
							},
						},
					],
					error: { testid: "second-error" },
				},
			],
		});

		await user.click(submitButton());

		expect(onSubmit).not.toHaveBeenCalled();
		expect(screen.getByTestId("first")).toHaveAttribute("aria-invalid", "true");
		expect(screen.getByTestId("first-error")).toBeInTheDocument();
		expect(screen.getByTestId("second")).not.toHaveAttribute("aria-invalid");
		expect(screen.queryByTestId("second-error")).toBe(null);
	});

	it("removes the previous registered field id when another control takes over", async () => {
		const onSubmit = preventing();

		const { user } = await render(FormFields, {
			form: { onsubmit: onSubmit },
			fields: [
				{
					controls: [
						{
							kind: "switch",
							props: { required: true, "data-testid": "first" },
						},
						{
							kind: "switch",
							props: {
								required: true,
								defaultChecked: true,
								"data-testid": "second",
							},
						},
					],
					error: {},
				},
			],
		});

		await user.click(submitButton());

		expect(onSubmit).toHaveBeenCalledTimes(1);
		expect(screen.queryByTestId("error")).toBe(null);
		expect(screen.getByTestId("first")).not.toHaveAttribute("aria-invalid");
		expect(screen.getByTestId("second")).not.toHaveAttribute("aria-invalid");
	});

	it("unmounted fields should be removed from the form", async () => {
		const submitSpy = preventing();
		const name: FieldSpec = {
			key: "name",
			root: { name: "name" },
			controls: [{ props: { defaultValue: "Alice" } }],
		};
		const email: FieldSpec = {
			key: "email",
			root: { name: "email" },
			controls: [{ props: { defaultValue: "", required: true, "data-testid": "email" } }],
		};

		const { user, setProps } = await render(FormFields, {
			form: { onsubmit: submitSpy },
			fields: [name, email],
		});

		await user.click(submitButton());
		expect(submitSpy.mock.calls.length).toBe(0);
		expect(screen.getByTestId("email")).toHaveAttribute("aria-invalid", "true");

		await setProps({ fields: [name] });
		await user.click(submitButton());
		expect(submitSpy.mock.calls.length).toBe(1);
	});

	it("excludes disabled fieldset fields from validation and onFormSubmit values", async () => {
		const handleSubmit = vi.fn();

		await render(FormFields, {
			form: { onFormSubmit: handleSubmit },
			fields: [
				{
					fieldset: { disabled: true },
					root: { name: "disabled" },
					controls: [{ props: { required: true, "data-testid": "disabled" } }],
				},
				{
					root: { name: "enabled" },
					controls: [{ props: { defaultValue: "sent" } }],
				},
			],
		});

		fireEvent.click(submitButton());

		expect(handleSubmit).toHaveBeenCalledTimes(1);
		expect(handleSubmit.mock.lastCall?.[0]).toEqual({ enabled: "sent" });
		expect(screen.getByTestId("disabled")).not.toHaveAttribute("aria-invalid");
	});

	it("clears invalid UI when a fieldset field becomes disabled", async () => {
		const handleSubmit = vi.fn();
		const fields = (disabled: boolean): FieldSpec[] => [
			{
				fieldset: { disabled },
				root: { name: "disabled" },
				controls: [{ props: { required: true, "data-testid": "control" } }],
				error: {},
			},
		];

		const { user, setProps } = await render(FormFields, {
			form: { onFormSubmit: handleSubmit },
			fields: fields(false),
		});

		await user.click(submitButton());

		expect(handleSubmit).not.toHaveBeenCalled();
		expect(screen.getByTestId("control")).toHaveAttribute("aria-invalid", "true");
		expect(screen.getByTestId("error")).toBeInTheDocument();

		await setProps({ fields: fields(true) });

		expect(screen.getByTestId("control")).toBeDisabled();
		expect(screen.getByTestId("control")).not.toHaveAttribute("aria-invalid");
		expect(screen.queryByTestId("error")).toBe(null);

		await user.click(submitButton());

		expect(handleSubmit).toHaveBeenCalledTimes(1);
		expect(handleSubmit.mock.lastCall?.[0]).toEqual({});

		await setProps({ fields: fields(false) });
		await user.click(submitButton());

		expect(handleSubmit).toHaveBeenCalledTimes(1);
		expect(screen.getByTestId("control")).toHaveAttribute("aria-invalid", "true");
		expect(screen.getByTestId("error")).toBeInTheDocument();
	});

	it("clears invalid attributes when a field control becomes disabled", async () => {
		const handleSubmit = vi.fn();
		const fields = (disabled: boolean): FieldSpec[] => [
			{
				root: { name: "disabled" },
				controls: [{ props: { disabled, required: true, "data-testid": "control" } }],
			},
		];

		const { user, setProps } = await render(FormFields, {
			form: { onFormSubmit: handleSubmit },
			fields: fields(false),
		});

		await user.click(submitButton());

		expect(screen.getByTestId("control")).toHaveAttribute("aria-invalid", "true");

		await setProps({ fields: fields(true) });

		expect(screen.getByTestId("control")).toBeDisabled();
		expect(screen.getByTestId("control")).not.toHaveAttribute("aria-invalid");

		await user.click(submitButton());

		expect(handleSubmit).toHaveBeenCalledTimes(1);
		expect(handleSubmit.mock.lastCall?.[0]).toEqual({});
	});

	it("re-registers field controls when they become enabled again", async () => {
		const handleSubmit = vi.fn();
		const fields = (disabled: boolean): FieldSpec[] => [
			{
				root: { name: "control" },
				controls: [{ props: { disabled, required: true, "data-testid": "control" } }],
			},
		];

		const { user, setProps } = await render(FormFields, {
			form: { onFormSubmit: handleSubmit },
			fields: fields(false),
		});

		await user.click(submitButton());

		expect(handleSubmit).not.toHaveBeenCalled();
		expect(screen.getByTestId("control")).toHaveAttribute("aria-invalid", "true");

		await setProps({ fields: fields(true) });
		await user.click(submitButton());

		expect(handleSubmit).toHaveBeenCalledTimes(1);
		expect(handleSubmit.mock.lastCall?.[0]).toEqual({});

		await setProps({ fields: fields(false) });
		await user.click(submitButton());

		expect(handleSubmit).toHaveBeenCalledTimes(1);
		expect(screen.getByTestId("control")).toHaveAttribute("aria-invalid", "true");

		await user.type(screen.getByTestId("control"), "sent");
		await user.click(submitButton());

		expect(handleSubmit).toHaveBeenCalledTimes(2);
		expect(handleSubmit.mock.lastCall?.[0]).toEqual({ control: "sent" });
	});

	it("does not submit when invalid prop remains true even if validate returns null", async () => {
		const submitSpy = vi.fn();
		const validateSpy = vi.fn(() => null);

		const { user } = await render(FormFields, {
			form: { onsubmit: submitSpy },
			fields: [
				{
					root: {
						name: "name",
						invalid: true,
						validate: validateSpy,
						validationMode: "onChange",
					},
					controls: [{ props: { "data-testid": "name" } }],
					error: { testid: "name-error" },
				},
			],
		});

		const input = screen.getByTestId("name");
		await user.click(input);
		await user.keyboard("o");

		expect(validateSpy.mock.calls.length).toBe(1);

		await user.click(screen.getByText("Submit"));

		expect(submitSpy.mock.calls.length).toBe(0);
		expect(input).toHaveAttribute("aria-invalid", "true");
	});
});
