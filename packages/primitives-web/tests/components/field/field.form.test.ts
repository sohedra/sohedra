// Field validation outside a Form: the validate prop, async results and their pending state, and
// each validationMode, as the control, label, description and errors show them.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import FieldRoot from "#lib/components/field/field-root.svelte";
import type { Field } from "#lib/components/field/index.js";

import {
	blur,
	byTestId,
	change,
	click,
	createDeferredValidator,
	flushMicrotasks,
	focus,
} from "./field-test-utils.js";
import FieldFixture from "./fixtures/field-fixture.svelte";

const minLength = (value: unknown) => ((value as string).length < 3 ? "error" : null);

describe("Field.Root", () => {
	const root = () => byTestId("root");
	const control = () => byTestId<HTMLInputElement>("control");

	const label = () => byTestId("label");
	const description = () => byTestId("description");

	describe("prop: validate", () => {
		it("when not in <Form> the function does not run by default", async () => {
			const validateSpy = vi.fn(() => "error");
			await render(FieldFixture, { root: { validate: validateSpy }, errors: [{}] });

			expect(page.getByText("error").query()).toBe(null);

			focus(control());
			change(control(), "abc");
			expect(validateSpy.mock.calls.length).toBe(0);
			expect(page.getByText("error").query()).toBe(null);

			blur(control());
			expect(validateSpy.mock.calls.length).toBe(0);
			expect(page.getByText("error").query()).toBe(null);
		});

		describe("async validation pending state", () => {
			it.each(["onSubmit", "onChange", "onBlur"] as const)(
				"publishes neutral validity while a validator is in flight in %s mode",
				async (validationMode) => {
					let resolveValidate: ((value: string | null) => void) | undefined;
					const validate = vi.fn(
						() =>
							new Promise<string | null>((resolve) => {
								resolveValidate = resolve;
							}),
					);

					await render(FieldFixture, {
						root: { name: "username", validationMode, validate },
						errors: [{}],
						form: {},
					});

					focus(control());
					change(control(), "taken");
					if (validationMode === "onBlur") {
						blur(control());
					} else if (validationMode === "onSubmit") {
						click(page.getByText("submit").element() as HTMLElement);
					}

					expect(validate).toHaveBeenCalledTimes(1);
					expect(root()).not.toHaveAttribute("data-valid");
					expect(root()).not.toHaveAttribute("data-invalid");
					expect(control()).not.toHaveAttribute("aria-invalid");
					expect(page.getByTestId("error").query()).toBe(null);

					resolveValidate?.("Username is taken");
					await flushMicrotasks();

					expect(root()).toHaveAttribute("data-invalid", "");
					expect(control()).toHaveAttribute("aria-invalid", "true");
					expect(byTestId("error")).toHaveTextContent("Username is taken");
				},
			);

			it.each(["onChange", "onBlur"] as const)(
				"retires a previously valid result to neutral while revalidating in %s mode",
				async (validationMode) => {
					const { validate, resolvers } = createDeferredValidator();

					await render(FieldFixture, { root: { validationMode, validate }, errors: [{}] });

					focus(control());
					change(control(), "good");
					if (validationMode === "onBlur") {
						blur(control());
					}

					resolvers[0](null);
					await flushMicrotasks();

					expect(root()).toHaveAttribute("data-valid", "");

					if (validationMode === "onBlur") {
						focus(control());
						blur(control());
					} else {
						change(control(), "taken");
					}

					// A valid result never blocks submission, so it retires to neutral mid-flight.
					expect(root()).not.toHaveAttribute("data-valid");
					expect(root()).not.toHaveAttribute("data-invalid");

					resolvers[1]("Username is taken");
					await flushMicrotasks();

					expect(root()).toHaveAttribute("data-invalid", "");
					expect(byTestId("error")).toHaveTextContent("Username is taken");
				},
			);

			it.each(["onChange", "onBlur"] as const)(
				"keeps a previously resolved error while revalidating in %s mode",
				async (validationMode) => {
					const { validate, resolvers } = createDeferredValidator();
					const onSubmit = vi.fn();

					await render(FieldFixture, {
						root: { name: "username", validationMode, validate },
						errors: [{}],
						form: { onSubmit },
					});

					focus(control());
					change(control(), "taken");
					if (validationMode === "onBlur") {
						blur(control());
					}

					resolvers[0]("Username is taken");
					await flushMicrotasks();

					expect(root()).toHaveAttribute("data-invalid", "");

					// A keystroke would optimistically clear the error through the revalidate path, so
					// re-trigger validation without changing the value.
					if (validationMode === "onBlur") {
						focus(control());
						blur(control());
					} else {
						change(control(), "taken2");
					}

					// The resolved error stays published mid-flight so it keeps blocking submission.
					expect(root()).toHaveAttribute("data-invalid", "");
					expect(byTestId("error")).toHaveTextContent("Username is taken");

					click(page.getByText("submit").element() as HTMLElement);

					expect(onSubmit).not.toHaveBeenCalled();

					resolvers[resolvers.length - 1](null);
					await flushMicrotasks();

					expect(root()).not.toHaveAttribute("data-invalid");
					expect(page.getByTestId("error").query()).toBe(null);
				},
			);

			it("retires a stale native error to neutral once the constraint passes again", async () => {
				const { validate, resolvers } = createDeferredValidator();
				const onSubmit = vi.fn();

				await render(FieldFixture, {
					root: { name: "email", validationMode: "onChange", validate },
					control: { type: "email" },
					errors: [{}],
					form: { onSubmit },
				});

				change(control(), "nope");

				resolvers[resolvers.length - 1](null);
				await flushMicrotasks();

				expect(root()).toHaveAttribute("data-invalid", "");

				change(control(), "name@example.com");

				// `nextState` already carries the fresh native verdict, so the previous native error must
				// not survive the pending window and keep blocking submission.
				expect(root()).not.toHaveAttribute("data-invalid");
				expect(root()).not.toHaveAttribute("data-valid");
				expect(page.getByTestId("error").query()).toBe(null);

				click(page.getByText("submit").element() as HTMLElement);

				expect(onSubmit).toHaveBeenCalledTimes(1);

				resolvers[resolvers.length - 1](null);
				await flushMicrotasks();

				expect(root()).toHaveAttribute("data-valid", "");
			});
		});

		it("accepts synchronous and async validators with no return value", async () => {
			await render(FieldRoot, { "data-testid": "sync", validate: () => {} });
			await render(FieldRoot, { "data-testid": "async", validate: async () => {} });

			await expect.element(page.getByTestId("sync")).toBeInTheDocument();
			await expect.element(page.getByTestId("async")).toBeInTheDocument();
		});
	});

	describe("prop: validationMode", () => {
		describe("onChange", () => {
			it("validates the field on change", async () => {
				await render(FieldFixture, {
					root: { validationMode: "onChange", validate: minLength },
					errors: [{}],
				});

				expect(page.getByText("error").query()).toBe(null);

				change(control(), "t");

				expect(control()).toHaveAttribute("data-invalid", "");
				expect(control()).toHaveAttribute("aria-invalid", "true");
			});
		});

		describe("onBlur", () => {
			it("validates the field on blur", async () => {
				await render(FieldFixture, {
					root: { validationMode: "onBlur", validate: minLength },
					errors: [{}],
				});

				expect(page.getByText("error").query()).toBe(null);

				focus(control());
				change(control(), "t");

				expect(control()).not.toHaveAttribute("data-invalid");

				blur(control());

				expect(control()).toHaveAttribute("data-invalid", "");
				expect(control()).toHaveAttribute("aria-invalid", "true");
			});

			it("should not mark invalid if `valueMissing` is the only error and not yet dirtied", async () => {
				await render(FieldFixture, {
					root: { validationMode: "onBlur" },
					control: { required: true },
				});

				focus(control());
				blur(control());

				expect(control()).not.toHaveAttribute("data-invalid");
				expect(control()).not.toHaveAttribute("aria-invalid");
			});

			it("does not publish errors while `valueMissing` is suppressed", async () => {
				let latestValidity: Field.Validity.State | null = null;

				await render(FieldFixture, {
					root: { validationMode: "onBlur" },
					control: { required: true },
					onValidity: (validity: Field.Validity.State) => {
						latestValidity = validity;
					},
				});

				focus(control());
				blur(control());

				expect(latestValidity!.validity.valid).toBe(true);
				expect(latestValidity!.errors).toEqual([]);
				expect(latestValidity!.error).toBe("");
			});

			it("should mark invalid if `valueMissing` is the only error and dirtied", async () => {
				await render(FieldFixture, {
					root: { validationMode: "onBlur" },
					control: { required: true },
				});

				focus(control());
				change(control(), "a");
				change(control(), "");
				blur(control());

				expect(control()).toHaveAttribute("data-invalid", "");
				expect(control()).toHaveAttribute("aria-invalid", "true");
			});

			it("supports async validation", async () => {
				await render(FieldFixture, {
					root: { validationMode: "onBlur", validate: () => Promise.resolve("error") },
					errors: [{}],
				});

				expect(page.getByText("error").query()).toBe(null);

				focus(control());
				blur(control());

				await flushMicrotasks();

				await expect.element(page.getByText("error")).toBeInTheDocument();
			});

			it("ignores stale async validation results", async () => {
				const { validate, byValue } = createDeferredValidator();

				await render(FieldFixture, {
					root: { validationMode: "onChange", validate },
					errors: [{}],
				});

				change(control(), "old");
				change(control(), "new");

				byValue.new(null);
				await flushMicrotasks();

				expect(page.getByText("old error").query()).toBe(null);
				expect(control()).not.toHaveAttribute("aria-invalid");

				byValue.old("old error");
				await flushMicrotasks();

				expect(page.getByText("old error").query()).toBe(null);
				expect(control()).not.toHaveAttribute("aria-invalid");
			});

			it("should apply [data-field] style hooks to field components", async () => {
				await render(FieldFixture, {
					root: { validationMode: "onBlur" },
					control: { required: true },
					label: {},
					description: {},
					errors: [{}],
				});

				expect(control()).not.toHaveAttribute("data-valid");
				expect(label()).not.toHaveAttribute("data-valid");
				expect(description()).not.toHaveAttribute("data-valid");
				expect(page.getByTestId("error").query()).toBe(null);

				focus(control());
				change(control(), "a");
				change(control(), "");
				blur(control());

				expect(control()).toHaveAttribute("data-invalid", "");
				expect(label()).toHaveAttribute("data-invalid", "");
				expect(description()).toHaveAttribute("data-invalid", "");
				expect(byTestId("error")).toHaveAttribute("data-invalid", "");

				control().value = "value";
				focus(control());
				blur(control());

				expect(control()).toHaveAttribute("data-valid", "");
				expect(label()).toHaveAttribute("data-valid", "");
				expect(description()).toHaveAttribute("data-valid", "");
				expect(page.getByTestId("error").query()).toBe(null);
			});

			describe("revalidation", () => {
				it("revalidates on change for `valueMissing`", async () => {
					await render(FieldFixture, {
						root: { validationMode: "onBlur" },
						control: { required: true },
						errors: [{}],
					});

					focus(control());
					change(control(), "t");
					blur(control());

					expect(control()).not.toHaveAttribute("aria-invalid", "true");

					focus(control());
					change(control(), "");
					blur(control());

					expect(control()).toHaveAttribute("aria-invalid");
				});

				it("handles both `required` and `typeMismatch`", async () => {
					await render(FieldFixture, {
						root: { validationMode: "onBlur" },
						control: { type: "email", required: true },
						errors: [{}],
					});

					expect(page.getByTestId("error").query()).toBe(null);

					focus(control());
					blur(control());

					expect(control()).not.toHaveAttribute("aria-invalid");

					focus(control());
					change(control(), "tt");
					blur(control());

					expect(control()).toHaveAttribute("aria-invalid", "true");

					focus(control());
					change(control(), "");
					blur(control());

					expect(control()).toHaveAttribute("aria-invalid", "true");

					focus(control());
					change(control(), "email@email.com");
					blur(control());

					expect(control()).not.toHaveAttribute("aria-invalid");
				});

				it("revalidates on change when clearing a type mismatch leaves only `valueMissing`", async () => {
					await render(FieldFixture, {
						root: { validationMode: "onBlur" },
						control: { type: "email", required: true },
						errors: [
							{ testid: "type-error", match: "typeMismatch", text: "Invalid email" },
							{ testid: "required-error", match: "valueMissing", text: "Required" },
						],
					});

					focus(control());
					change(control(), "invalid");
					blur(control());

					expect(page.getByTestId("type-error").query()).not.toBe(null);
					expect(page.getByTestId("required-error").query()).toBe(null);

					focus(control());
					change(control(), "");

					expect(page.getByTestId("type-error").query()).toBe(null);
					expect(page.getByTestId("required-error").query()).not.toBe(null);
				});

				it("clears valueMissing on change but defers other native errors like typeMismatch until blur when both are active", async () => {
					await render(FieldFixture, {
						root: { validationMode: "onBlur" },
						control: { type: "email", required: true },
						errors: [{}],
					});

					const error = () => page.getByTestId("error").query();

					focus(control());
					blur(control());
					expect(control()).not.toHaveAttribute("aria-invalid", "true");
					expect(error()).toBe(null);

					focus(control());
					change(control(), "a");
					change(control(), "");
					blur(control());

					expect(control()).toHaveAttribute("aria-invalid", "true");
					expect(error()).not.toBe(null);

					focus(control());
					change(control(), "t");

					// The field becomes temporarily valid because only 'valueMissing' is checked for immediate clearing.
					// Other errors like 'typeMismatch' are deferred to the next blur/submit.
					expect(control()).not.toHaveAttribute("aria-invalid", "true");
					expect(error()).toBe(null);

					blur(control());

					expect(control()).toHaveAttribute("aria-invalid", "true");
					expect(error()).not.toBe(null);
					expect(error()!.textContent).not.toBe("");

					focus(control());
					change(control(), "test@example.com");

					expect(control()).not.toHaveAttribute("aria-invalid", "true");
					expect(error()).toBe(null);

					blur(control());

					expect(control()).not.toHaveAttribute("aria-invalid", "true");
					expect(error()).toBe(null);
				});
			});

			describe("computed validity state", () => {
				it("should not mark field as invalid for valueMissing if not dirty", async () => {
					await render(FieldFixture, {
						root: { validationMode: "onBlur" },
						control: { required: true },
					});

					focus(control());
					blur(control());

					expect(control()).not.toHaveAttribute("data-invalid");
					expect(control()).not.toHaveAttribute("aria-invalid");
				});

				it("should mark field as invalid for valueMissing if dirty", async () => {
					await render(FieldFixture, {
						root: { validationMode: "onBlur" },
						control: { required: true },
					});

					// Mark as touched and dirtied
					focus(control());
					change(control(), "a");
					change(control(), "");
					blur(control());

					// valueMissing is true, and markedDirtyRef is true, so valid should be false
					expect(control()).toHaveAttribute("data-invalid", "");
					expect(control()).toHaveAttribute("aria-invalid", "true");
				});

				it("should mark field as invalid for other errors (e.g., typeMismatch) even if not dirty", async () => {
					await render(FieldFixture, {
						root: { validationMode: "onBlur" },
						control: { type: "email", defaultValue: "not_an_email@" },
					});

					// Mark as touched but not dirty
					focus(control());
					blur(control());

					// typeMismatch is true, so valid should be false regardless of dirty state
					expect(control()).toHaveAttribute("data-invalid", "");
					expect(control()).toHaveAttribute("aria-invalid", "true");
				});
			});
		});
	});
});
