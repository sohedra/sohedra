// Field.Root in a Form, and the custom validity it shares with code outside the field: one field
// in fixtures/field-fixture.svelte with `form`, several in ../form/fixtures/form-fields.svelte.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import type { Form } from "#lib/components/form/index.js";

import { createRenderer, fireEvent, screen } from "../../shim/index.js";
import FormFields, { type FieldSpec } from "../form/fixtures/form-fields.svelte";
import {
	blur,
	byTestId,
	change,
	createDeferredValidator,
	flushMicrotasks,
	focus,
} from "./field-test-utils.js";
import FieldFixture from "./fixtures/field-fixture.svelte";

describe("Field.Root in a Form", () => {
	const { render } = createRenderer();

	const root = () => screen.getByTestId("root");
	const control = () => screen.getByTestId<HTMLInputElement>("control");
	const submit = () => fireEvent.click(screen.getByText("submit"));

	describe("prop: disabled", () => {
		it("keeps a disabled field with form errors marked invalid", async () => {
			await render(FieldFixture, {
				form: { errors: { name: "Server error" } },
				root: { name: "name", disabled: true },
			});

			expect(control()).toHaveAttribute("data-invalid", "");
			// It does not participate in native constraint validation.
			expect(control()).not.toHaveAttribute("aria-invalid");
		});
	});

	describe("prop: validate", () => {
		it("runs after native validations", async () => {
			await render(FieldFixture, {
				form: {},
				root: { validate: (value: unknown) => (value === "ab" ? "custom error" : null) },
				control: { required: true },
				errors: [{ match: "valueMissing", text: "value missing" }, { match: "customError" }],
			});

			expect(screen.queryByText("value missing")).toBe(null);
			expect(screen.queryByText("custom error")).toBe(null);

			submit();
			expect(screen.queryByText("value missing")).not.toBe(null);
			expect(screen.queryByText("custom error")).toBe(null);

			focus(control());
			// revalidate
			change(control(), "ab");
			expect(screen.queryByText("value missing")).toBe(null);
			expect(screen.queryByText("custom error")).not.toBe(null);

			change(control(), "");
			expect(screen.queryByText("value missing")).not.toBe(null);
		});

		it.each([
			{ label: "an empty array", validate: () => [] },
			{ label: "an undefined", validate: () => undefined },
			{ label: "an empty string", validate: () => "" },
			{ label: "an array of empty strings", validate: () => ["", ""] },
		])("treats $label result as valid", async ({ validate }) => {
			const onSubmit = vi.fn();

			await render(FieldFixture, {
				form: { onSubmit },
				root: { name: "field", validationMode: "onChange", validate },
				errors: [{}],
			});

			change(control(), "abc");

			expect(control()).not.toHaveAttribute("aria-invalid");
			expect(control()).not.toHaveAttribute("data-invalid");
			expect(screen.queryByTestId("error")).toBe(null);
			expect(control()).toHaveProperty("validationMessage", "");

			submit();

			expect(onSubmit).toHaveBeenCalledTimes(1);
		});

		describe("async validation pending state", () => {
			it.each(["onSubmit", "onChange", "onBlur"] as const)(
				"keeps a native constraint failure published while the validator is in flight in %s mode",
				async (validationMode) => {
					const onSubmit = vi.fn();
					const validate = vi.fn(() => new Promise<string | null>(() => {}));

					await render(FieldFixture, {
						form: { onSubmit },
						root: { name: "username", validationMode, validate },
						control: { required: true },
						errors: [{}],
					});

					submit();

					// In `onBlur` mode a native failure short-circuits the validator, so nothing is in
					// flight and the failure is published by the regular end-of-commit path instead.
					expect(validate).toHaveBeenCalledTimes(validationMode === "onBlur" ? 0 : 1);
					expect(onSubmit).not.toHaveBeenCalled();
					expect(root()).toHaveAttribute("data-invalid", "");
					expect(control()).toHaveAttribute("aria-invalid", "true");

					await flushMicrotasks();
				},
			);

			it("retires a resolved async error to neutral while revalidating in onSubmit mode", async () => {
				const onSubmit = vi.fn();
				const { validate, resolvers } = createDeferredValidator();

				await render(FieldFixture, {
					form: { onSubmit },
					root: { name: "username", validate },
					errors: [{}],
				});

				submit();

				resolvers[0]("Username is taken");
				await flushMicrotasks();

				expect(root()).toHaveAttribute("data-invalid", "");

				submit();

				// An async result can't block submission in `onSubmit` mode, so the neutral state lets
				// the second submit through.
				expect(onSubmit).toHaveBeenCalledTimes(2);
				expect(root()).not.toHaveAttribute("data-valid");
				expect(root()).not.toHaveAttribute("data-invalid");
				expect(control()).not.toHaveAttribute("aria-invalid");
				expect(screen.queryByTestId("error")).toBe(null);

				resolvers[1](null);
				await flushMicrotasks();

				expect(root()).toHaveAttribute("data-valid", "");
				expect(screen.queryByTestId("error")).toBe(null);
			});
		});

		it("should apply aria-invalid prop to control once validation finishes", async () => {
			await render(FieldFixture, { form: {}, root: { validate: () => "error" }, errors: [{}] });

			expect(control()).not.toHaveAttribute("aria-invalid");

			submit();
			expect(control()).toHaveAttribute("aria-invalid", "true");
		});

		it("unmounted fields are excluded from the validate fn", async () => {
			const validateSpy = vi.fn();
			const input1: FieldSpec = {
				key: "input1",
				root: { name: "input1" },
				controls: [{ props: { defaultValue: "one" } }],
			};
			const input2: FieldSpec = {
				key: "input2",
				root: { name: "input2", validate: validateSpy },
				controls: [{ props: { defaultValue: "two" } }],
			};
			const { setProps } = await render(FormFields, {
				form: { onsubmit: (event: SubmitEvent) => event.preventDefault() },
				fields: [input1, input2],
			});

			fireEvent.click(screen.getByText("Submit"));

			expect(validateSpy.mock.calls.length).toBe(1);
			expect(validateSpy.mock.calls[0][1]).toEqual({ input1: "one", input2: "two" });

			await setProps({ fields: [input2] });
			fireEvent.click(screen.getByText("Submit"));

			expect(validateSpy.mock.calls.length).toBe(2);
			expect(validateSpy.mock.lastCall?.[1]).toEqual({ input2: "two" });
		});

		it("uses the Field.Control name for form submission and form validation values", async () => {
			const handleSubmit = vi.fn();
			const validate = vi.fn((_value: unknown, _formValues: Form.Values) => null);

			await render(FormFields, {
				form: { onFormSubmit: handleSubmit },
				fields: [
					{ controls: [{ props: { name: "email", defaultValue: "one@example.com" } }] },
					{
						root: { name: "confirmEmail", validate },
						controls: [{ props: { defaultValue: "one@example.com" } }],
					},
				],
			});

			fireEvent.click(screen.getByText("Submit"));

			expect(validate.mock.lastCall?.[1]).toEqual({
				email: "one@example.com",
				confirmEmail: "one@example.com",
			});
			expect(handleSubmit.mock.lastCall?.[0]).toEqual({
				email: "one@example.com",
				confirmEmail: "one@example.com",
			});
		});

		it("updates the Field.Control name fallback when the name changes", async () => {
			const handleSubmit = vi.fn();
			const fields = (name: string | undefined): FieldSpec[] => [
				{ controls: [{ props: { name, defaultValue: "one@example.com" } }] },
			];

			const { setProps } = await render(FormFields, {
				form: { onFormSubmit: handleSubmit },
				fields: fields("email"),
			});

			fireEvent.click(screen.getByText("Submit"));
			expect(handleSubmit.mock.lastCall?.[0]).toEqual({ email: "one@example.com" });

			await setProps({ fields: fields("alternateEmail") });
			fireEvent.click(screen.getByText("Submit"));
			expect(handleSubmit.mock.lastCall?.[0]).toEqual({ alternateEmail: "one@example.com" });

			await setProps({ fields: fields(undefined) });
			fireEvent.click(screen.getByText("Submit"));
			expect(handleSubmit.mock.lastCall?.[0]).toEqual({});
		});

		it("uses the Field.Control name fallback when the Field.Root name is removed", async () => {
			const fields = (rootName: string | undefined): FieldSpec[] => [
				{
					root: { name: rootName },
					controls: [{ props: { name: "email" } }],
					error: { testid: "default-error" },
				},
			];

			const { setProps } = await render(FormFields, {
				form: { errors: { email: "Email is already taken" } },
				fields: fields("rootEmail"),
			});

			expect(screen.getByRole("textbox")).not.toHaveAttribute("aria-invalid");
			expect(screen.queryByTestId("default-error")).toBe(null);

			await setProps({ fields: fields(undefined) });

			expect(screen.getByRole("textbox")).toHaveAttribute("aria-invalid", "true");
			expect(screen.getByTestId("default-error")).toHaveTextContent("Email is already taken");
		});
	});

	describe("prop: validationMode", () => {
		describe("onSubmit", () => {
			it("should validate the field on submit", async () => {
				await render(FieldFixture, { form: {}, root: { validate: () => "error" }, errors: [{}] });

				expect(screen.queryByText("error")).toBe(null);

				submit();

				expect(screen.queryByText("error")).not.toBe(null);
			});

			it("revalidates on change", async () => {
				await render(FieldFixture, {
					form: {},
					control: { type: "url", required: true, defaultValue: "" },
					errors: [{}],
				});

				expect(screen.queryByTestId("error")).toBe(null);

				submit();
				expect(screen.queryByTestId("error")).not.toBe(null);

				change(control(), "http://example");
				expect(screen.queryByTestId("error")).toBe(null);
			});
		});
	});

	describe("custom validity ownership", () => {
		it("keeps a message set outside the field when submitting", async () => {
			const onFormSubmit = vi.fn();

			await render(FieldFixture, {
				form: { onFormSubmit },
				root: { name: "external" },
				errors: [{}],
			});

			control().setCustomValidity("external error");

			submit();

			expect(onFormSubmit).not.toHaveBeenCalled();
			expect(control().validationMessage).toBe("external error");
			expect(screen.getByTestId("error")).toHaveTextContent("external error");
		});

		it("ignores a message set outside the field on a control barred from validation", async () => {
			const onFormSubmit = vi.fn();

			await render(FieldFixture, {
				form: { onFormSubmit },
				root: { name: "field", validationMode: "onChange" },
				control: { readonly: true },
				errors: [{}],
			});

			expect(control().willValidate).toBe(false);
			control().setCustomValidity("external error");

			change(control(), "abc");

			expect(control()).not.toHaveAttribute("data-invalid");
			expect(screen.queryByTestId("error")).toBe(null);

			submit();

			expect(onFormSubmit).toHaveBeenCalledTimes(1);
		});
	});
});

describe("Field.Root", () => {
	const control = () => byTestId<HTMLInputElement>("control");

	describe("custom validity ownership", () => {
		it("keeps a message set outside the field when validating on change", async () => {
			await render(FieldFixture, { root: { validationMode: "onChange" }, errors: [{}] });

			control().setCustomValidity("external error");

			change(control(), "abc");

			expect(control().validationMessage).toBe("external error");
			expect(control()).toHaveAttribute("data-invalid", "");
			expect(byTestId("error")).toHaveTextContent("external error");
		});

		it("keeps a message set outside the field when revalidating on change", async () => {
			await render(FieldFixture, {
				root: { validationMode: "onBlur" },
				control: { required: true },
				errors: [{}],
			});

			focus(control());
			change(control(), "a");
			change(control(), "");
			blur(control());
			expect(control()).toHaveAttribute("data-invalid", "");

			control().setCustomValidity("external error");
			change(control(), "abc");

			expect(control().validationMessage).toBe("external error");
			expect(control()).toHaveAttribute("data-invalid", "");
			expect(byTestId("error")).toHaveTextContent("external error");
		});

		it("keeps other native errors deferred while a message set outside the field survives", async () => {
			const handleValidity = vi.fn();
			await render(FieldFixture, {
				root: { name: "field", validationMode: "onBlur" },
				control: { type: "email", required: true },
				errors: [{ testid: "type-mismatch", match: "typeMismatch", text: "invalid email" }],
				onValidity: handleValidity,
			});

			focus(control());
			change(control(), "a");
			change(control(), "");
			blur(control());
			expect(control()).toHaveAttribute("data-invalid", "");

			control().setCustomValidity("external error");
			change(control(), "abc");

			expect(page.getByTestId("type-mismatch").query()).toBe(null);
			expect(handleValidity.mock.lastCall?.[0].validity.typeMismatch).toBe(false);
			expect(handleValidity.mock.lastCall?.[0].validity.customError).toBe(true);
			expect(handleValidity.mock.lastCall?.[0].validity.valid).toBe(false);
			expect(handleValidity.mock.lastCall?.[0].errors).toEqual(["external error"]);
		});

		it("clears the message it set itself", async () => {
			await render(FieldFixture, {
				root: {
					validationMode: "onChange",
					validate: (value: unknown) => (value === "bad" ? "custom error\r\nmore" : null),
				},
				errors: [{}],
			});

			change(control(), "bad");

			expect(control().validationMessage).toBe("custom error\nmore");

			change(control(), "good");

			expect(control().validationMessage).toBe("");
			expect(page.getByTestId("error").query()).toBe(null);
		});

		it("restores a message its own one displaced", async () => {
			await render(FieldFixture, {
				root: {
					validationMode: "onChange",
					validate: (value: unknown) => (value === "bad" ? "custom error" : null),
				},
				errors: [{}],
			});

			control().setCustomValidity("external error");

			change(control(), "bad");

			expect(control().validationMessage).toBe("custom error");

			change(control(), "good");

			expect(control().validationMessage).toBe("external error");
			expect(byTestId("error")).toHaveTextContent("external error");
		});

		it("does not restore a message that was withdrawn while its own one was installed", async () => {
			await render(FieldFixture, {
				root: {
					validationMode: "onChange",
					validate: (value: unknown) => (value === "bad" ? "custom error" : null),
				},
				errors: [{}],
			});

			control().setCustomValidity("external error");

			change(control(), "bad");

			expect(control().validationMessage).toBe("custom error");

			control().setCustomValidity("");

			change(control(), "good");

			expect(control().validationMessage).toBe("");
			expect(page.getByTestId("error").query()).toBe(null);
		});

		it("clears its own message on an input that became disabled", async () => {
			let failing = true;
			const validate = () => (failing ? "custom error" : null);
			const { component, rerender } = await render(FieldFixture, {
				root: { validate },
				control: { disabled: false },
			});

			component.validate();
			flushSync();

			expect(control().validationMessage).toBe("custom error");

			await rerender({ control: { disabled: true } });
			flushSync();
			failing = false;
			component.validate();
			flushSync();
			await rerender({ control: { disabled: false } });
			flushSync();

			expect(control().validationMessage).toBe("");
		});

		it("does not adopt a native message as the message it displaced", async () => {
			await render(FieldFixture, {
				root: {
					validationMode: "onChange",
					validate: (value: unknown) => (value === "bad" ? "custom error" : null),
				},
				control: { type: "email" },
			});

			change(control(), "bad");
			expect(control().validationMessage).toBe("custom error");

			change(control(), "a@b.co");

			expect(control().validity.customError).toBe(false);
			expect(control().validationMessage).toBe("");
		});

		it("does not write its own message to a barred control", async () => {
			const { rerender } = await render(FieldFixture, {
				root: { validationMode: "onChange", validate: () => "custom error" },
				control: { readonly: true },
				errors: [{}],
			});

			control().setCustomValidity("external error");

			change(control(), "abc");

			expect(byTestId("error")).toHaveTextContent("custom error");

			await rerender({ control: { readonly: false } });
			flushSync();

			expect(control().validationMessage).toBe("external error");
		});
	});
});
