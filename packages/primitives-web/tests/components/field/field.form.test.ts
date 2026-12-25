// How a Field validates and shows the result on its parts (validate outside a Form, async results,
// each native constraint in onBlur mode), and the values of every control a Form validates and
// submits.

import type { ComponentProps } from "svelte";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { type Locator, userEvent } from "vitest/browser";

import FieldRoot from "#lib/components/field/field-root.svelte";
import type { FieldValidityState } from "#lib/components/field/index.js";

import { deferredValidator } from "../../kit/kit-form.js";
import { nextTask } from "../../kit/kit-frames.js";
import { tabAway } from "../../kit/kit-keyboard.js";
import FieldAllControls from "./fixtures/field-all-controls.svelte";
import FieldDemo from "./fixtures/field-demo.svelte";
import FieldInForm from "./fixtures/field-in-form.svelte";
import FieldSelectSliderSwap from "./fixtures/field-select-slider-swap.svelte";

interface SetupProps extends ComponentProps<typeof FieldDemo> {
	form?: ComponentProps<typeof FieldInForm>;
}

/** The demo, or the demo in a Form with `form`, with its parts. */
async function setup(props: SetupProps = {}) {
	const { form, ...field } = props;
	const screen = form
		? await render(FieldInForm, { ...field, ...form })
		: await render(FieldDemo, field);
	return {
		screen,
		root: screen.getByTestId("root"),
		control: screen.getByRole("textbox"),
		label: screen.getByTestId("label"),
		description: screen.getByTestId("description"),
		error: screen.getByTestId("error"),
		submit: () => userEvent.click(screen.getByRole("button", { name: "Submit" })),
	};
}

/** Focuses the control and moves focus on, as Tab does. */
async function focusAndBlur(control: Locator) {
	await userEvent.click(control);
	await tabAway();
}

describe("Field.Root", () => {
	describe("validate", () => {
		it("doesn't run outside a Form in the default mode", async () => {
			const validateSpy = vi.fn(() => "error");
			const { screen, control } = await setup({ root: { validate: validateSpy } });

			expect(screen.getByText("error").query()).toBe(null);

			await userEvent.click(control);
			await userEvent.fill(control, "abc");
			expect(validateSpy.mock.calls.length).toBe(0);
			expect(screen.getByText("error").query()).toBe(null);

			await tabAway();
			expect(validateSpy.mock.calls.length).toBe(0);
			expect(screen.getByText("error").query()).toBe(null);
		});

		// A part that needs no parent and no pointer, rendered directly.
		it("accepts synchronous and async validators that return nothing", async () => {
			const sync = await render(FieldRoot, { "data-testid": "sync", validate: () => {} });
			const async = await render(FieldRoot, { "data-testid": "async", validate: async () => {} });

			await expect.element(sync.getByTestId("sync")).toBeInTheDocument();
			await expect.element(async.getByTestId("async")).toBeInTheDocument();
		});
	});

	describe("while an async validator runs", () => {
		it.each(["onSubmit", "onChange", "onBlur"] as const)(
			"shows neutral validity while it is in flight in %s mode",
			async (validationMode) => {
				let resolveValidate: ((value: string | null) => void) | undefined;
				const validate = vi.fn(
					() =>
						new Promise<string | null>((resolve) => {
							resolveValidate = resolve;
						}),
				);
				const { root, control, error, submit } = await setup({
					root: { name: "username", validationMode, validate },
					form: {},
				});

				await userEvent.click(control);
				await userEvent.fill(control, "taken");
				if (validationMode === "onBlur") {
					await tabAway();
				} else if (validationMode === "onSubmit") {
					await submit();
				}

				await expect.poll(() => validate).toHaveBeenCalledTimes(1);
				await expect.element(root).not.toHaveAttribute("data-valid");
				await expect.element(root).not.toHaveAttribute("data-invalid");
				await expect.element(control).not.toHaveAttribute("aria-invalid");
				expect(error.query()).toBe(null);

				resolveValidate?.("Username is taken");

				await expect.element(root).toHaveAttribute("data-invalid", "");
				await expect.element(control).toHaveAttribute("aria-invalid", "true");
				await expect.element(error).toHaveTextContent("Username is taken");
			},
		);

		it.each(["onChange", "onBlur"] as const)(
			"retires a valid result to neutral while it revalidates in %s mode",
			async (validationMode) => {
				const { validate, resolvers } = deferredValidator();
				const { root, control, error } = await setup({ root: { validationMode, validate } });

				await userEvent.click(control);
				await userEvent.fill(control, "good");
				if (validationMode === "onBlur") {
					await tabAway();
				}

				await expect.poll(() => resolvers.length).toBe(1);
				resolvers[0]!(null);

				await expect.element(root).toHaveAttribute("data-valid", "");

				if (validationMode === "onBlur") {
					await focusAndBlur(control);
				} else {
					await userEvent.fill(control, "taken");
				}

				// A valid result never blocks submission, so it retires to neutral mid-flight.
				await expect.element(root).not.toHaveAttribute("data-valid");
				await expect.element(root).not.toHaveAttribute("data-invalid");

				resolvers[1]!("Username is taken");

				await expect.element(root).toHaveAttribute("data-invalid", "");
				await expect.element(error).toHaveTextContent("Username is taken");
			},
		);

		it.each(["onChange", "onBlur"] as const)(
			"keeps an error it resolved while it revalidates in %s mode",
			async (validationMode) => {
				const { validate, resolvers } = deferredValidator();
				const onSubmit = vi.fn();
				const { root, control, error, submit } = await setup({
					root: { name: "username", validationMode, validate },
					form: { onSubmit },
				});

				await userEvent.click(control);
				await userEvent.fill(control, "taken");
				if (validationMode === "onBlur") {
					await tabAway();
				}

				await expect.poll(() => resolvers.length).toBe(1);
				resolvers[0]!("Username is taken");

				await expect.element(root).toHaveAttribute("data-invalid", "");

				// A keystroke would optimistically clear the error through the revalidate path, so
				// re-trigger validation without changing the value.
				if (validationMode === "onBlur") {
					await focusAndBlur(control);
				} else {
					await userEvent.fill(control, "taken2");
				}

				// The resolved error stays published mid-flight so it keeps blocking submission.
				await expect.element(root).toHaveAttribute("data-invalid", "");
				await expect.element(error).toHaveTextContent("Username is taken");

				await submit();

				expect(onSubmit).not.toHaveBeenCalled();

				resolvers[resolvers.length - 1]!(null);

				await expect.element(root).not.toHaveAttribute("data-invalid");
				await expect.poll(() => error.query()).toBe(null);
			},
		);

		it("retires a stale native error to neutral once the constraint passes again", async () => {
			const { validate, resolvers } = deferredValidator();
			const onSubmit = vi.fn();
			const { root, control, error, submit } = await setup({
				root: { name: "email", validationMode: "onChange", validate },
				control: { type: "email" },
				form: { onSubmit },
			});

			await userEvent.fill(control, "nope");

			await expect.poll(() => resolvers.length).toBe(1);
			resolvers[resolvers.length - 1]!(null);

			await expect.element(root).toHaveAttribute("data-invalid", "");

			await userEvent.fill(control, "name@example.com");

			// `nextState` already carries the fresh native verdict, so the previous native error must
			// not survive the pending window and keep blocking submission.
			await expect.element(root).not.toHaveAttribute("data-invalid");
			await expect.element(root).not.toHaveAttribute("data-valid");
			expect(error.query()).toBe(null);

			await submit();

			expect(onSubmit).toHaveBeenCalledTimes(1);

			resolvers[resolvers.length - 1]!(null);

			await expect.element(root).toHaveAttribute("data-valid", "");
		});

		it("ignores a result for a value it no longer holds", async () => {
			const { validate, byValue } = deferredValidator();
			const { screen, control } = await setup({ root: { validationMode: "onChange", validate } });

			await userEvent.fill(control, "old");
			await userEvent.fill(control, "new");

			byValue.new!(null);
			await nextTask();

			expect(screen.getByText("old error").query()).toBe(null);
			await expect.element(control).not.toHaveAttribute("aria-invalid");

			byValue.old!("old error");
			await nextTask();

			expect(screen.getByText("old error").query()).toBe(null);
			await expect.element(control).not.toHaveAttribute("aria-invalid");
		});

		it("shows the newest value's result when an older one resolves last", async () => {
			const { validate, byValue } = deferredValidator();
			const { root, error, control } = await setup({
				root: { validationMode: "onChange", validate },
			});

			await userEvent.fill(control, "first");
			await userEvent.fill(control, "second");
			byValue.second!(null);
			await expect.element(root).toHaveAttribute("data-valid");
			byValue.first!("stale");
			await nextTask();

			await expect.element(root).toHaveAttribute("data-valid");
			expect(error.query()).toBe(null);
		});
	});

	describe("in onBlur mode", () => {
		it("isn't invalid while valueMissing is the only error and the value never changed", async () => {
			const { control } = await setup({
				root: { validationMode: "onBlur" },
				control: { required: true },
			});

			await focusAndBlur(control);

			await expect.element(control).not.toHaveAttribute("data-invalid");
			await expect.element(control).not.toHaveAttribute("aria-invalid");
		});

		it("publishes no errors while valueMissing is held back", async () => {
			let latestValidity: FieldValidityState | null = null;
			const { control } = await setup({
				root: { validationMode: "onBlur" },
				control: { required: true },
				onValidity: (validity: FieldValidityState) => {
					latestValidity = validity;
				},
			});

			await focusAndBlur(control);

			await expect.poll(() => latestValidity!.validity.valid).toBe(true);
			expect(latestValidity!.errors).toEqual([]);
			expect(latestValidity!.error).toBe("");
		});

		it("is invalid once valueMissing is the only error and the value changed", async () => {
			const { control } = await setup({
				root: { validationMode: "onBlur" },
				control: { required: true },
			});

			await userEvent.click(control);
			await userEvent.fill(control, "a");
			await userEvent.clear(control);
			await tabAway();

			await expect.element(control).toHaveAttribute("data-invalid", "");
			await expect.element(control).toHaveAttribute("aria-invalid", "true");
		});

		it("is invalid for another native error even when the value never changed", async () => {
			const { control } = await setup({
				root: { validationMode: "onBlur" },
				control: { type: "email", defaultValue: "not_an_email@" },
			});

			// Touched but not dirty.
			await focusAndBlur(control);

			// typeMismatch is true, so valid should be false regardless of dirty state
			await expect.element(control).toHaveAttribute("data-invalid", "");
			await expect.element(control).toHaveAttribute("aria-invalid", "true");
		});

		it("shows an async validator's result", async () => {
			const { screen, control } = await setup({
				root: { validationMode: "onBlur", validate: () => Promise.resolve("error") },
			});

			expect(screen.getByText("error").query()).toBe(null);

			await focusAndBlur(control);

			await expect.element(screen.getByText("error")).toBeInTheDocument();
		});

		it("shows data-invalid and data-valid on the control, the label and the description", async () => {
			const { control, label, description, error } = await setup({
				root: { validationMode: "onBlur" },
				control: { required: true },
			});

			await expect.element(control).not.toHaveAttribute("data-valid");
			await expect.element(label).not.toHaveAttribute("data-valid");
			await expect.element(description).not.toHaveAttribute("data-valid");
			expect(error.query()).toBe(null);

			await userEvent.click(control);
			await userEvent.fill(control, "a");
			await userEvent.clear(control);
			await tabAway();

			await expect.element(control).toHaveAttribute("data-invalid", "");
			await expect.element(label).toHaveAttribute("data-invalid", "");
			await expect.element(description).toHaveAttribute("data-invalid", "");
			await expect.element(error).toHaveAttribute("data-invalid", "");

			await userEvent.fill(control, "value");
			await tabAway();

			await expect.element(control).toHaveAttribute("data-valid", "");
			await expect.element(label).toHaveAttribute("data-valid", "");
			await expect.element(description).toHaveAttribute("data-valid", "");
			expect(error.query()).toBe(null);
		});

		describe("on a change after a blur", () => {
			it("revalidates valueMissing", async () => {
				const { control } = await setup({
					root: { validationMode: "onBlur" },
					control: { required: true },
				});

				await userEvent.click(control);
				await userEvent.fill(control, "t");
				await tabAway();

				await expect.element(control).not.toHaveAttribute("aria-invalid", "true");

				await userEvent.click(control);
				await userEvent.clear(control);
				await tabAway();

				await expect.element(control).toHaveAttribute("aria-invalid");
			});

			it("handles both required and typeMismatch", async () => {
				const { control, error } = await setup({
					root: { validationMode: "onBlur" },
					control: { type: "email", required: true },
				});

				expect(error.query()).toBe(null);

				await focusAndBlur(control);

				await expect.element(control).not.toHaveAttribute("aria-invalid");

				await userEvent.fill(control, "tt");
				await tabAway();

				await expect.element(control).toHaveAttribute("aria-invalid", "true");

				await userEvent.clear(control);
				await tabAway();

				await expect.element(control).toHaveAttribute("aria-invalid", "true");

				await userEvent.fill(control, "email@email.com");
				await tabAway();

				await expect.element(control).not.toHaveAttribute("aria-invalid");
			});

			it("switches to valueMissing when clearing a type mismatch leaves only that", async () => {
				const { screen, control } = await setup({
					root: { validationMode: "onBlur" },
					control: { type: "email", required: true },
					errors: [
						{ testid: "type-error", match: "typeMismatch", text: "Invalid email" },
						{ testid: "required-error", match: "valueMissing", text: "Required" },
					],
				});

				await userEvent.fill(control, "invalid");
				await tabAway();

				await expect.poll(() => screen.getByTestId("type-error").query()).not.toBe(null);
				expect(screen.getByTestId("required-error").query()).toBe(null);

				await userEvent.clear(control);

				await expect.poll(() => screen.getByTestId("type-error").query()).toBe(null);
				expect(screen.getByTestId("required-error").query()).not.toBe(null);
			});

			it("clears valueMissing on change but holds typeMismatch back until the blur", async () => {
				const { control, error } = await setup({
					root: { validationMode: "onBlur" },
					control: { type: "email", required: true },
				});

				await focusAndBlur(control);
				await expect.element(control).not.toHaveAttribute("aria-invalid", "true");
				expect(error.query()).toBe(null);

				await userEvent.fill(control, "a");
				await userEvent.clear(control);
				await tabAway();

				await expect.element(control).toHaveAttribute("aria-invalid", "true");
				expect(error.query()).not.toBe(null);

				await userEvent.fill(control, "t");

				// The field becomes temporarily valid because only 'valueMissing' is checked for immediate clearing.
				// Other errors like 'typeMismatch' are deferred to the next blur/submit.
				await expect.element(control).not.toHaveAttribute("aria-invalid", "true");
				expect(error.query()).toBe(null);

				await tabAway();

				await expect.element(control).toHaveAttribute("aria-invalid", "true");
				expect(error.query()).not.toBe(null);
				expect(error.element().textContent).not.toBe("");

				await userEvent.fill(control, "test@example.com");

				await expect.element(control).not.toHaveAttribute("aria-invalid", "true");
				expect(error.query()).toBe(null);

				await tabAway();

				await expect.element(control).not.toHaveAttribute("aria-invalid", "true");
				expect(error.query()).toBe(null);
			});
		});
	});
});

describe("Field.Root in a Form", () => {
	describe("the values a Form sees", () => {
		it("receives all form values as the 2nd argument", async () => {
			const validateSpy = vi.fn((_value: unknown, _formValues: Record<string, unknown>) => null);
			const onsubmit = vi.fn((event: SubmitEvent) => event.preventDefault());
			const screen = await render(FieldAllControls, { validate: validateSpy, onsubmit });

			await userEvent.click(screen.getByText("submit"));

			expect(validateSpy.mock.calls.length).toBe(1);
			expect(validateSpy.mock.calls[0]![1]).toEqual({
				checkbox: true,
				"checkbox-group": ["apple", "banana"],
				input: "https://example.com",
				"number-field": 13,
				"radio-group": "cats",
				slider: 12,
				"range-slider": [25, 70],
				switch: false,
			});
			expect(onsubmit).toHaveBeenCalledTimes(1);
		});

		it("receives all form values as the 2nd argument, a Select's among them", async () => {
			const validateSpy = vi.fn((_value: unknown, _formValues: Record<string, unknown>) => null);
			const onsubmit = vi.fn((event: SubmitEvent) => event.preventDefault());
			const screen = await render(FieldAllControls, {
				validate: validateSpy,
				onsubmit,
				withSelect: true,
			});

			await userEvent.click(screen.getByText("submit"));

			expect(validateSpy.mock.calls.length).toBe(1);
			expect(validateSpy.mock.calls[0]![1]).toEqual({
				checkbox: true,
				"checkbox-group": ["apple", "banana"],
				input: "https://example.com",
				"number-field": 13,
				"radio-group": "cats",
				select: "sans",
				slider: 12,
				"range-slider": [25, 70],
				switch: false,
			});
			expect(onsubmit).toHaveBeenCalledTimes(1);
		});

		it("submits the replacement control value when swapping field-aware controls", async () => {
			const handleSubmit = vi.fn();
			const screen = await render(FieldSelectSliderSwap, { onFormSubmit: handleSubmit });

			await userEvent.click(screen.getByText("submit"));

			expect(handleSubmit).toHaveBeenCalledTimes(1);
			expect(handleSubmit.mock.lastCall?.[0]).toEqual({ value: "sans" });

			await userEvent.click(screen.getByText("Toggle"));
			await userEvent.click(screen.getByText("submit"));

			expect(handleSubmit).toHaveBeenCalledTimes(2);
			expect(handleSubmit.mock.lastCall?.[0]).toEqual({ value: 12 });
		});
	});
});
