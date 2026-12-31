// Field.Root in a Form: validate and its results, an async validator at submit, the values the Form
// sees, its errors, and validationDebounceTime, on fake timers with real frames: those cases read
// the DOM with a plain `expect` once Svelte settled, since `expect.element` advances fake time.

import type { ComponentProps } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { type Locator, userEvent } from "vitest/browser";

import type { Form } from "#lib/components/form/index.js";

import { dispatch } from "../../kit/kit-events.js";
import { deferredValidator } from "../../kit/kit-form.js";
import { settle } from "../../kit/kit-frames.js";
import CheckboxInField from "../checkbox/fixtures/checkbox-in-field.svelte";
import FormFields, { type FieldSpec } from "../form/fixtures/form-fields.svelte";
import FieldBoundInForm from "./fixtures/field-bound-in-form.svelte";
import FieldControlAndSwitch from "./fixtures/field-control-and-switch.svelte";
import FieldDemo from "./fixtures/field-demo.svelte";
import FieldInForm from "./fixtures/field-in-form.svelte";
import FieldNumberField from "./fixtures/field-number-field.svelte";

/** The demo in a Form, with its parts. */
async function setup(props: ComponentProps<typeof FieldInForm> = {}) {
	const screen = await render(FieldInForm, props);
	return {
		screen,
		root: screen.getByTestId("root"),
		control: screen.getByRole("textbox"),
		error: screen.getByTestId("error"),
		submit: () => userEvent.click(screen.getByRole("button", { name: "Submit" })),
	};
}

describe("Field.Root", () => {
	describe("in a Form", () => {
		it("follows the name a NumberField gives its field as it changes", async () => {
			const handleSubmit = vi.fn();
			const screen = await render(FieldNumberField, {
				name: "quantity",
				defaultValue: 13,
				onFormSubmit: handleSubmit,
			});
			const submit = screen.getByRole("button", { name: "submit" });

			await userEvent.click(submit);
			expect(handleSubmit.mock.lastCall?.[0]).toEqual({ quantity: 13 });

			await userEvent.click(screen.getByRole("button", { name: "Change name" }));
			await userEvent.click(submit);
			expect(handleSubmit.mock.lastCall?.[0]).toEqual({ amount: 13 });

			await userEvent.click(screen.getByRole("button", { name: "Clear name" }));
			await userEvent.click(submit);
			expect(handleSubmit.mock.lastCall?.[0]).toEqual({});
		});

		it("keeps a disabled field with Form errors marked invalid", async () => {
			const { control } = await setup({
				form: { errors: { name: "Server error" } },
				root: { name: "name", disabled: true },
			});

			await expect.element(control).toHaveAttribute("data-invalid", "");
			// It does not participate in native constraint validation.
			await expect.element(control).not.toHaveAttribute("aria-invalid");
		});

		it("validates the field on submit in onSubmit mode", async () => {
			const { screen, submit } = await setup({ root: { validate: () => "error" } });

			expect(screen.getByText("error").query()).toBe(null);

			await submit();

			await expect.poll(() => screen.getByText("error").query()).not.toBe(null);
		});

		it("sets aria-invalid on the control once validation finishes", async () => {
			const { control, submit } = await setup({ root: { validate: () => "error" } });

			await expect.element(control).not.toHaveAttribute("aria-invalid");

			await submit();
			await expect.element(control).toHaveAttribute("aria-invalid", "true");
		});
	});

	describe("validate", () => {
		it("runs after the native constraints", async () => {
			const { screen, control, submit } = await setup({
				root: { validate: (value: unknown) => (value === "ab" ? "custom error" : null) },
				control: { required: true },
				errors: [{ match: "valueMissing", text: "value missing" }, { match: "customError" }],
			});
			const text = (content: string) => screen.getByText(content).query();

			expect(text("value missing")).toBe(null);
			expect(text("custom error")).toBe(null);

			await submit();
			await expect.poll(() => text("value missing")).not.toBe(null);
			expect(text("custom error")).toBe(null);

			// revalidate
			await userEvent.fill(control, "ab");
			await expect.poll(() => text("value missing")).toBe(null);
			expect(text("custom error")).not.toBe(null);

			await userEvent.clear(control);
			await expect.poll(() => text("value missing")).not.toBe(null);
		});

		it.each([
			{ label: "an empty array", validate: () => [] },
			{ label: "an undefined", validate: () => undefined },
			{ label: "an empty string", validate: () => "" },
			{ label: "an array of empty strings", validate: () => ["", ""] },
		])("treats $label result as valid", async ({ validate }) => {
			const onSubmit = vi.fn();
			const { control, error, submit } = await setup({
				onSubmit,
				root: { name: "field", validationMode: "onChange", validate },
			});

			await userEvent.fill(control, "abc");

			await expect.element(control).not.toHaveAttribute("aria-invalid");
			await expect.element(control).not.toHaveAttribute("data-invalid");
			expect(error.query()).toBe(null);
			expect(control.element()).toHaveProperty("validationMessage", "");

			await submit();

			expect(onSubmit).toHaveBeenCalledTimes(1);
		});

		describe("while an async validator runs at submit", () => {
			it.each(["onSubmit", "onChange", "onBlur"] as const)(
				"keeps a native constraint failure shown in %s mode",
				async (validationMode) => {
					const onSubmit = vi.fn();
					const validate = vi.fn(() => new Promise<string | null>(() => {}));
					const { root, control, submit } = await setup({
						onSubmit,
						root: { name: "username", validationMode, validate },
						control: { required: true },
					});

					await submit();

					await expect.element(root).toHaveAttribute("data-invalid", "");
					// In `onBlur` mode a native failure short-circuits the validator, so nothing is in
					// flight and the failure is published by the regular end-of-commit path instead.
					expect(validate).toHaveBeenCalledTimes(validationMode === "onBlur" ? 0 : 1);
					expect(onSubmit).not.toHaveBeenCalled();
					await expect.element(control).toHaveAttribute("aria-invalid", "true");
				},
			);

			it("retires a resolved error to neutral while it revalidates in onSubmit mode", async () => {
				const onSubmit = vi.fn();
				const { validate, resolvers } = deferredValidator();
				const { root, control, error, submit } = await setup({
					onSubmit,
					root: { name: "username", validate },
				});

				await submit();

				await expect.poll(() => resolvers.length).toBe(1);
				resolvers[0]!("Username is taken");

				await expect.element(root).toHaveAttribute("data-invalid", "");

				await submit();

				// An async result can't block submission in `onSubmit` mode, so the neutral state lets
				// the second submit through.
				await expect.poll(() => onSubmit).toHaveBeenCalledTimes(2);
				await expect.element(root).not.toHaveAttribute("data-valid");
				await expect.element(root).not.toHaveAttribute("data-invalid");
				await expect.element(control).not.toHaveAttribute("aria-invalid");
				expect(error.query()).toBe(null);

				resolvers[1]!(null);

				await expect.element(root).toHaveAttribute("data-valid", "");
				expect(error.query()).toBe(null);
			});
		});
	});

	describe("the values a Form sees", () => {
		it("leaves an unmounted field out of the validate function's values", async () => {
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
			const screen = await render(FormFields, {
				form: { onsubmit: (event: SubmitEvent) => event.preventDefault() },
				fields: [input1, input2],
			});
			const submit = screen.getByRole("button", { name: "Submit" });

			await userEvent.click(submit);

			expect(validateSpy.mock.calls.length).toBe(1);
			expect(validateSpy.mock.calls[0]![1]).toEqual({ input1: "one", input2: "two" });

			await screen.rerender({ fields: [input2] });
			await userEvent.click(submit);

			expect(validateSpy.mock.calls.length).toBe(2);
			expect(validateSpy.mock.lastCall?.[1]).toEqual({ input2: "two" });
		});

		it("names the values by the Field.Control name for submission and validation", async () => {
			const handleSubmit = vi.fn();
			const validate = vi.fn((_value: unknown, _formValues: Form.Values) => null);
			const screen = await render(FormFields, {
				form: { onFormSubmit: handleSubmit },
				fields: [
					{ controls: [{ props: { name: "email", defaultValue: "one@example.com" } }] },
					{
						root: { name: "confirmEmail", validate },
						controls: [{ props: { defaultValue: "one@example.com" } }],
					},
				],
			});

			await userEvent.click(screen.getByRole("button", { name: "Submit" }));

			expect(validate.mock.lastCall?.[1]).toEqual({
				email: "one@example.com",
				confirmEmail: "one@example.com",
			});
			expect(handleSubmit.mock.lastCall?.[0]).toEqual({
				email: "one@example.com",
				confirmEmail: "one@example.com",
			});
		});

		it("follows the Field.Control name as it changes", async () => {
			const handleSubmit = vi.fn();
			const fields = (name: string | undefined): FieldSpec[] => [
				{ controls: [{ props: { name, defaultValue: "one@example.com" } }] },
			];
			const screen = await render(FormFields, {
				form: { onFormSubmit: handleSubmit },
				fields: fields("email"),
			});
			const submit = screen.getByRole("button", { name: "Submit" });

			await userEvent.click(submit);
			expect(handleSubmit.mock.lastCall?.[0]).toEqual({ email: "one@example.com" });

			await screen.rerender({ fields: fields("alternateEmail") });
			await userEvent.click(submit);
			expect(handleSubmit.mock.lastCall?.[0]).toEqual({ alternateEmail: "one@example.com" });

			await screen.rerender({ fields: fields(undefined) });
			await userEvent.click(submit);
			expect(handleSubmit.mock.lastCall?.[0]).toEqual({});
		});

		it("falls back to the Field.Control name once the Field.Root name is removed", async () => {
			const fields = (rootName: string | undefined): FieldSpec[] => [
				{
					root: { name: rootName },
					controls: [{ props: { name: "email" } }],
					error: { testid: "default-error" },
				},
			];
			const screen = await render(FormFields, {
				form: { errors: { email: "Email is already taken" } },
				fields: fields("rootEmail"),
			});
			const control = screen.getByRole("textbox");

			await expect.element(control).not.toHaveAttribute("aria-invalid");
			expect(screen.getByTestId("default-error").query()).toBe(null);

			await screen.rerender({ fields: fields(undefined) });

			await expect.element(control).toHaveAttribute("aria-invalid", "true");
			await expect
				.element(screen.getByTestId("default-error"))
				.toHaveTextContent("Email is already taken");
		});
	});

	describe("with Form errors", () => {
		it.each(["onBlur", "onSubmit"] as const)(
			"turns a server error valid once the user types in %s mode",
			async (validationMode) => {
				const { root, control, error } = await setup({
					form: { errors: { email: "Already taken" } },
					root: { name: "email", validationMode },
				});

				await expect.element(root).toHaveAttribute("data-invalid");
				await expect.element(error).toHaveTextContent("Already taken");
				await expect.element(control).toHaveAttribute("aria-invalid", "true");

				await userEvent.fill(control, "other@example.com");

				await expect.element(root).toHaveAttribute("data-valid");
				expect(error.query()).toBe(null);
				await expect.element(control).not.toHaveAttribute("aria-invalid");
			},
		);

		it("revalidates on each change after the first submit in onSubmit mode", async () => {
			const validate = vi.fn((value: unknown) => (value === "bad" ? "Bad value" : null));
			const { control, error, submit } = await setup({ root: { name: "email", validate } });

			await userEvent.fill(control, "bad");
			expect(validate).not.toHaveBeenCalled();

			await submit();
			await expect.element(error).toHaveTextContent("Bad value");
			expect(validate).toHaveBeenLastCalledWith("bad", { email: "bad" });

			await userEvent.fill(control, "good");
			await expect.poll(() => error.query()).toBe(null);
			expect(validate).toHaveBeenLastCalledWith("good", { email: "good" });

			await userEvent.fill(control, "bad");
			await expect.element(error).toHaveTextContent("Bad value");
		});
	});
});

describe("Field.Root validationDebounceTime", () => {
	beforeEach(() => {
		vi.useFakeTimers({
			toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date", "performance"],
		});
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	/** Lets `ms` of fake time pass, and the promises it settles, then applies Svelte's updates. */
	async function rest(ms: number) {
		await vi.advanceTimersByTimeAsync(ms);
		await settle();
	}

	/**
	 * Fake time: a real input advances fake time by up to 50 ms, so a case timed to within the
	 * debounce types its value as one input event, at the fake time it means.
	 */
	function typeNow(control: Locator, value: string) {
		const input = control.element() as HTMLInputElement;
		input.value = value;
		dispatch(input, "input");
	}

	const minLength = (value: unknown) => ((value as string).length < 3 ? "error" : null);

	async function setupDemo(props: ComponentProps<typeof FieldDemo>) {
		const screen = await render(FieldDemo, props);
		return {
			screen,
			root: screen.getByTestId("root"),
			control: screen.getByRole("textbox"),
			error: screen.getByTestId("error"),
		};
	}

	it("validates once the time has passed since the last change", async () => {
		const { screen, control } = await setupDemo({
			root: { validationDebounceTime: 100, validationMode: "onChange", validate: minLength },
		});

		expect(screen.getByText("error").query()).toBe(null);

		typeNow(control, "t");

		expect(control.element()).not.toHaveAttribute("aria-invalid");

		await rest(99);

		typeNow(control, "te");

		await rest(99);

		expect(control.element()).not.toHaveAttribute("aria-invalid");

		await rest(1);

		expect(control.element()).toHaveAttribute("aria-invalid", "true");
		expect(screen.getByText("error").query()).not.toBe(null);
	});

	it("validates a checkbox once the time has passed since its change", async () => {
		const validate = vi.fn((value: unknown) => (value ? "error" : null));
		const screen = await render(CheckboxInField, {
			root: { validationDebounceTime: 100, validationMode: "onChange", validate },
		});
		const checkbox = screen.getByRole("checkbox").element() as HTMLElement;

		// Fake time: a real click advances fake time past the debounce.
		dispatch(checkbox, "click");

		expect(validate).not.toHaveBeenCalled();
		expect(checkbox).not.toHaveAttribute("aria-invalid");

		await rest(99);

		expect(validate).not.toHaveBeenCalled();
		expect(checkbox).not.toHaveAttribute("aria-invalid");

		await rest(1);

		expect(validate).toHaveBeenCalledTimes(1);
		expect(checkbox).toHaveAttribute("aria-invalid", "true");
		expect(screen.getByText("error").query()).not.toBe(null);
	});

	it("keeps a pending validation armed across the control's first registration", async () => {
		const validate = vi.fn(() => "error");
		const { control, error } = await setupDemo({
			root: { validationDebounceTime: 100, validationMode: "onChange", validate },
		});

		await userEvent.fill(control, "abc");

		await rest(100);

		expect(validate).toHaveBeenCalledTimes(1);
		expect(error.element()).toHaveTextContent("error");
	});

	it("validates an empty value right away", async () => {
		const validate = vi.fn(() => null);
		const { control } = await setupDemo({
			root: { validationMode: "onChange", validationDebounceTime: 100, validate },
		});

		typeNow(control, "a");
		expect(validate).not.toHaveBeenCalled();

		typeNow(control, "");
		expect(validate).toHaveBeenCalledTimes(1);
		expect(validate).toHaveBeenLastCalledWith("", {});

		await rest(200);
		expect(validate).toHaveBeenCalledTimes(1);
	});

	it("marks the field touched when Enter is pressed", async () => {
		const { root, control } = await setupDemo({});

		await userEvent.click(control);
		await userEvent.keyboard("{Enter}");
		await settle();

		expect(root.element()).toHaveAttribute("data-touched");
	});

	it("ignores an async result the next change superseded", async () => {
		const { validate: deferred, byValue } = deferredValidator();
		const validate = vi.fn(deferred);
		const { screen, control } = await setupDemo({
			root: { validationDebounceTime: 100, validationMode: "onChange", validate },
		});

		await userEvent.fill(control, "old");
		await rest(100);

		expect(validate.mock.lastCall?.[0]).toBe("old");

		await userEvent.fill(control, "new");

		byValue.old!("old error");
		await rest(0);

		expect(screen.getByText("old error").query()).toBe(null);
		expect(control.element()).not.toHaveAttribute("aria-invalid");

		await rest(100);

		byValue.new!(null);
		await rest(0);

		expect(validate.mock.lastCall?.[0]).toBe("new");
		expect(screen.getByText("old error").query()).toBe(null);
		expect(control.element()).not.toHaveAttribute("aria-invalid");
	});

	describe("drops a pending validation", () => {
		it("when the control unmounts", async () => {
			const validate = vi.fn(() => "error");
			const { screen, root, control, error } = await setupDemo({
				root: { validationDebounceTime: 100, validationMode: "onChange", validate },
			});

			typeNow(control, "abc");

			await rest(99);

			await screen.rerender({ mounted: false });

			await rest(100);

			expect(validate).not.toHaveBeenCalled();
			expect(error.query()).toBe(null);
			expect(root.element()).not.toHaveAttribute("data-invalid");
		});

		it("when another field-aware control takes over", async () => {
			const validate = vi.fn(() => "error");
			const screen = await render(FieldControlAndSwitch, { validate });

			typeNow(screen.getByTestId("control"), "abc");

			await rest(99);

			// Fake time: a real click advances fake time past the debounce.
			dispatch(screen.getByRole("button", { name: "add switch" }), "click");

			await rest(100);

			expect(validate).not.toHaveBeenCalled();
			expect(screen.getByTestId("error").query()).toBe(null);
			expect(screen.getByTestId("root").element()).not.toHaveAttribute("data-invalid");
		});

		it("when the form resets", async () => {
			const validate = vi.fn(() => "error");
			const screen = await render(FieldBoundInForm, {
				plain: true,
				root: { validationMode: "onChange", validationDebounceTime: 100, validate },
				control: { defaultValue: "start" },
				withError: true,
			});
			const control = screen.getByTestId("control");

			typeNow(control, "edited");
			// Fake time: a real click on Reset advances fake time past the debounce.
			(screen.getByTestId("form").element() as HTMLFormElement).reset();
			await rest(1);
			await rest(200);

			expect(validate).not.toHaveBeenCalled();
			expect(control.element()).toHaveValue("start");
			expect(screen.getByTestId("error").query()).toBe(null);
		});
	});
});
