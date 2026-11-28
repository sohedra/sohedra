// Form's own props and submission: errors on its fields, onFormSubmit and native submission,
// novalidate, validationMode, a reset, and hydrating server errors.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import type { Form } from "#lib/components/form/index.js";

import { renderOnServer, ssrHydration } from "../../kit/kit-server.js";
import { createRenderer, fireEvent, screen, waitFor } from "../../shim/index.js";
import { change } from "../field/field-test-utils.js";
import FormFields, { type FieldSpec } from "./fixtures/form-fields.svelte";
import FormSsr from "./fixtures/form-ssr.svelte";

const submitButton = () => screen.getByRole("button", { name: "Submit" });

describe("<Form />", () => {
	const { render } = createRenderer();

	describe("prop: errors", () => {
		it("should mark <Field.Control> as invalid and populate <Field.Error>", async () => {
			await render(FormFields, {
				form: { errors: { foo: "bar" } },
				fields: [{ root: { name: "foo" }, error: {} }],
			});

			expect(screen.getByTestId("error")).toHaveTextContent("bar");
			expect(screen.getByRole("textbox")).toHaveAttribute("aria-invalid", "true");
		});

		it("should not mark <Field.Control> as invalid if no error is provided", async () => {
			await render(FormFields, {
				fields: [{ root: { name: "foo" }, error: {} }],
			});

			expect(screen.queryByTestId("error")).toBe(null);
			expect(screen.getByRole("textbox")).not.toHaveAttribute("aria-invalid");
		});

		it("focuses asynchronously replaced external errors and clears only the changed own property", async () => {
			const fields: FieldSpec[] = ["first", "second"].map((name) => ({
				root: { name },
				controls: [{ props: { "data-testid": name } }],
				error: { testid: `${name}-error` },
			}));
			const { user, setProps } = await render(FormFields, {
				fields,
				form: {
					onFormSubmit: () => {
						const nextErrors = Object.create(null) as Record<string, string>;
						nextErrors.first = "First error";
						nextErrors.second = "Second error";
						void Promise.resolve().then(() =>
							setProps({
								form: { errors: nextErrors, onFormSubmit: () => {} },
							}),
						);
					},
				},
			});

			await user.click(submitButton());
			await waitFor(() => expect(screen.getByTestId("first")).toHaveFocus());
			expect(screen.getByTestId("first-error")).toHaveTextContent("First error");
			expect(screen.getByTestId("second-error")).toHaveTextContent("Second error");

			await user.type(screen.getByTestId("first"), "a");

			expect(screen.queryByTestId("first-error")).toBe(null);
			expect(screen.getByTestId("second-error")).toHaveTextContent("Second error");
		});

		async function renderApp() {
			const fields: FieldSpec[] = ["name", "age"].map((name) => ({
				root: { name },
				controls: [{ props: { "data-testid": name } }],
				error: { testid: `${name}-error` },
			}));
			const onsubmit = (event: SubmitEvent) => {
				event.preventDefault();
				const formData = new FormData(event.currentTarget as HTMLFormElement);
				const name = formData.get("name") as string;
				const age = formData.get("age") as string;
				void result.setProps({
					form: {
						onsubmit,
						errors: {
							...(name === "" && { name: "Name is required" }),
							...(age === "" && { age: "Age is required" }),
						},
					},
				});
			};
			const result = await render(FormFields, {
				fields,
				form: { errors: {}, onsubmit },
			});
			return result;
		}

		it("focuses the first invalid field only on submit", async () => {
			const { user } = await renderApp();

			const name = screen.getByTestId("name");
			const age = screen.getByTestId("age");

			await user.click(submitButton());

			expect(name).toHaveFocus();

			change(name, "John");

			expect(age).not.toHaveFocus();

			await user.click(submitButton());

			expect(age).toHaveFocus();

			change(age, "42");

			await user.click(submitButton());

			expect(age).not.toHaveFocus();
		});

		it("does not swap focus immediately on change after two submissions", async () => {
			const { user } = await renderApp();

			const name = screen.getByTestId("name");
			const age = screen.getByTestId("age");

			await user.click(submitButton());

			expect(name).toHaveFocus();

			await user.click(submitButton());

			change(name, "John");

			expect(age).not.toHaveFocus();
		});

		it("removes errors upon change", async () => {
			await renderApp();

			const name = screen.getByTestId("name");
			const age = screen.getByTestId("age");

			fireEvent.click(screen.getByText("Submit"));

			expect(screen.queryByTestId("name-error")).not.toBe(null);
			expect(screen.queryByTestId("age-error")).not.toBe(null);

			change(name, "John");
			change(age, "42");
			expect(screen.queryByTestId("name-error")).toBe(null);
			expect(screen.queryByTestId("age-error")).toBe(null);
		});

		it("runs field validation on first change after Form error is set", async () => {
			const validateSpy = vi.fn((value: unknown) => (value === "abcd" ? "field error" : null));
			const onsubmit = (event: SubmitEvent) => {
				event.preventDefault();
				const formData = new FormData(event.currentTarget as HTMLFormElement);
				const name = formData.get("name") as string;
				void setProps({
					form: {
						onsubmit,
						errors: name === "abcde" ? { name: "submit error" } : {},
					},
				});
			};
			const { user, setProps } = await render(FormFields, {
				form: { errors: {}, onsubmit },
				fields: [
					{
						root: { name: "name", validate: validateSpy },
						controls: [{ props: { "data-testid": "name" } }],
						error: { testid: "name-error" },
					},
				],
			});

			const input = screen.getByTestId("name");
			await user.click(input);
			await user.keyboard("abcde");
			await user.click(submitButton());
			expect(screen.queryByTestId("name-error")).not.toBe(null);
			expect(screen.getByTestId("name-error")).toHaveTextContent("submit error");

			validateSpy.mockClear();

			await user.click(input);
			// value changes from 'abcde' to 'abcd'
			await user.keyboard("{Backspace}");
			expect(validateSpy.mock.calls.length).toBe(1);
			expect(screen.queryByTestId("name-error")).not.toBe(null);
			expect(screen.getByTestId("name-error")).toHaveTextContent("field error");
		});

		it("runs field validation on change when invalid prop is true and validationMode is onChange", async () => {
			const validateSpy = vi.fn(() => "field error");

			const { user } = await render(FormFields, {
				form: { errors: { name: "server error" } },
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
			expect(screen.getByTestId("name-error")).toHaveTextContent("server error");

			await user.click(input);
			await user.keyboard("a");

			expect(validateSpy.mock.calls.length).toBe(1);
			expect(screen.getByTestId("name-error")).toHaveTextContent("field error");
			expect(input).toHaveAttribute("aria-invalid", "true");
		});

		it("does not run field validation on change for onBlur mode when invalid prop is true", async () => {
			const validateSpy = vi.fn(() => "field error");

			const { user } = await render(FormFields, {
				form: { errors: { name: "server error" } },
				fields: [
					{
						root: {
							name: "name",
							invalid: true,
							validate: validateSpy,
							validationMode: "onBlur",
						},
						controls: [{ props: { "data-testid": "name" } }],
						error: { testid: "name-error" },
					},
				],
			});

			const input = screen.getByTestId("name");
			expect(screen.getByTestId("name-error")).toHaveTextContent("server error");

			await user.click(input);
			await user.keyboard("a");
			expect(validateSpy.mock.calls.length).toBe(0);
			expect(screen.queryByTestId("name-error")).toBe(null);

			await user.tab();
			expect(validateSpy.mock.calls.length).toBe(1);
			expect(screen.getByTestId("name-error")).toHaveTextContent("field error");
		});

		// `setProps` checks two switches in one commit.
		it("removes errors for every field that changes within a single commit", async () => {
			const errors = { a: "A error", b: "B error", c: "C error" };
			const fields = (checked: Record<string, boolean>): FieldSpec[] =>
				["a", "b", "c"].map((name) => ({
					root: { name },
					controls: [{ kind: "switch", props: { checked: checked[name] ?? false } }],
					error: { testid: `${name}-error` },
				}));

			const { setProps } = await render(FormFields, {
				form: { errors },
				fields: fields({}),
			});

			expect(screen.queryByTestId("a-error")).not.toBe(null);
			expect(screen.queryByTestId("b-error")).not.toBe(null);
			expect(screen.queryByTestId("c-error")).not.toBe(null);

			await setProps({ fields: fields({ a: true, b: true }) });

			expect(screen.queryByTestId("a-error")).toBe(null);
			expect(screen.queryByTestId("b-error")).toBe(null);
			expect(screen.queryByTestId("c-error")).not.toBe(null);
		});
	});

	describe("prop: onFormSubmit", () => {
		it("does not run when the form is invalid", async () => {
			const submitSpy = vi.fn();

			await render(FormFields, {
				form: { onFormSubmit: submitSpy },
				fields: [
					{
						root: { name: "username" },
						controls: [{ props: { defaultValue: "", required: true } }],
						error: {},
					},
				],
			});
			expect(screen.queryByTestId("error")).toBe(null);
			fireEvent.click(screen.getByText("Submit"));
			expect(submitSpy.mock.calls.length).toBe(0);
			expect(screen.queryByTestId("error")).not.toBe(null);
		});
	});

	describe("prop: novalidate", () => {
		it("should disable native validation if set to true (default)", async () => {
			await render(FormFields, {
				form: { "data-testid": "form" } as Form.Props,
			});
			expect(screen.getByTestId("form")).toHaveAttribute("novalidate");
		});

		it("should enable native validation if set to false", async () => {
			await render(FormFields, {
				form: { novalidate: false, "data-testid": "form" } as Form.Props,
			});
			expect(screen.getByTestId("form")).not.toHaveAttribute("novalidate");
		});
	});
});

describe("Form (Sohedra)", () => {
	const { render } = createRenderer();

	describe("submission", () => {
		it("lets a valid form without onFormSubmit submit natively", async () => {
			const onWindowSubmit = vi.fn();
			const onsubmit = vi.fn();
			await render(FormFields, {
				form: { onsubmit },
				fields: [{ root: { name: "name" }, controls: [{ props: { defaultValue: "Ada" } }] }],
				onWindowSubmit,
			});

			fireEvent.click(submitButton());

			expect(onsubmit).toHaveBeenCalledTimes(1);
			// Nothing prevented the native submission (the fixture's window listener stops it there).
			expect(onWindowSubmit).toHaveBeenCalledWith(true);
		});

		it("prevents the native submission when onFormSubmit is set, and runs after onsubmit", async () => {
			const calls: string[] = [];
			const onWindowSubmit = vi.fn();
			await render(FormFields, {
				form: {
					onsubmit: () => calls.push("onsubmit"),
					onFormSubmit: () => calls.push("onFormSubmit"),
				},
				fields: [{ root: { name: "name" }, controls: [{ props: { defaultValue: "Ada" } }] }],
				onWindowSubmit,
			});

			fireEvent.click(submitButton());

			expect(calls).toEqual(["onsubmit", "onFormSubmit"]);
			expect(onWindowSubmit).toHaveBeenCalledWith(false);
		});

		it("skips onFormSubmit when onsubmit calls preventSohedraHandler", async () => {
			const onFormSubmit = vi.fn();
			await render(FormFields, {
				form: {
					onsubmit: (event: SubmitEvent & { preventSohedraHandler: () => void }) => {
						event.preventDefault();
						event.preventSohedraHandler();
					},
					onFormSubmit,
				},
				fields: [{ root: { name: "name" }, controls: [{ props: { defaultValue: "Ada" } }] }],
			});

			fireEvent.click(submitButton());

			expect(onFormSubmit).not.toHaveBeenCalled();
		});

		it("hands plain values to onFormSubmit and to validators, never state proxies", async () => {
			let validatorValues: Record<string, unknown> | undefined;
			const onFormSubmit = vi.fn();
			await render(FormFields, {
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

			fireEvent.click(submitButton());

			const [values, details] = onFormSubmit.mock.lastCall!;
			expect(values).toEqual({ name: "Ada", news: true });
			// A `$state` proxy can't be cloned.
			expect(structuredClone(values)).toEqual(values);
			expect(structuredClone(validatorValues)).toEqual(values);
			expect(details.reason).toBe("none");
			expect(details.event.defaultPrevented).toBe(true);

			// Mutating the received values doesn't reach the form.
			values.name = "Grace";
			fireEvent.click(submitButton());
			expect(onFormSubmit.mock.lastCall?.[0]).toEqual({ name: "Ada", news: true });
			expect(onFormSubmit.mock.lastCall?.[0]).not.toBe(values);
		});
	});

	describe("prop: validationMode", () => {
		const textField = (root: Record<string, unknown> = {}): FieldSpec[] => [
			{
				root: {
					name: "name",
					validate: (value: unknown) => (value === "ab" ? "too short" : null),
					...root,
				},
				controls: [{ props: { "data-testid": "name" } }],
				error: {},
			},
		];

		it("validates on every change with onChange", async () => {
			await render(FormFields, { form: { validationMode: "onChange" }, fields: textField() });
			const input = screen.getByTestId("name");

			change(input, "ab");
			expect(screen.getByTestId("error")).toHaveTextContent("too short");

			change(input, "abc");
			expect(screen.queryByTestId("error")).toBe(null);
		});

		it("validates only on blur with onBlur", async () => {
			await render(FormFields, { form: { validationMode: "onBlur" }, fields: textField() });
			const input = screen.getByTestId("name");

			input.focus();
			change(input, "ab");
			expect(screen.queryByTestId("error")).toBe(null);

			input.blur();
			flushSync();
			expect(screen.getByTestId("error")).toHaveTextContent("too short");
		});

		it("lets a Field's own validationMode override the Form's", async () => {
			await render(FormFields, {
				form: { validationMode: "onChange" },
				fields: textField({ validationMode: "onBlur" }),
			});
			const input = screen.getByTestId("name");

			input.focus();
			change(input, "ab");
			expect(screen.queryByTestId("error")).toBe(null);

			input.blur();
			flushSync();
			expect(screen.getByTestId("error")).toHaveTextContent("too short");
		});

		it("validates only on submit by default", async () => {
			await render(FormFields, { form: { onFormSubmit: () => {} }, fields: textField() });
			const input = screen.getByTestId("name");

			input.focus();
			change(input, "ab");
			input.blur();
			flushSync();
			expect(screen.queryByTestId("error")).toBe(null);

			fireEvent.click(submitButton());
			expect(screen.getByTestId("error")).toHaveTextContent("too short");
		});
	});

	describe("reset", () => {
		it("restores defaults without onValueChange, clears validity and form errors", async () => {
			const onValueChange = vi.fn();
			const fields: FieldSpec[] = [
				{
					root: { name: "name" },
					controls: [
						{
							props: { defaultValue: "Ada", required: true, onValueChange, "data-testid": "name" },
						},
					],
					error: { testid: "name-error" },
				},
				{
					root: { name: "email" },
					controls: [{ props: { "data-testid": "email" } }],
					error: { testid: "email-error" },
				},
			];
			const { user } = await render(FormFields, {
				form: { errors: { email: "Email is already taken" } },
				fields,
				reset: true,
			});

			const name = screen.getByTestId<HTMLInputElement>("name");
			change(name, "");
			onValueChange.mockClear();
			fireEvent.click(submitButton());
			expect(name).toHaveAttribute("aria-invalid", "true");
			expect(screen.getByTestId("email-error")).toHaveTextContent("Email is already taken");

			await user.click(screen.getByRole("button", { name: "Reset" }));
			// The fields follow the reset a task later.
			await waitFor(() => expect(name).toHaveValue("Ada"));

			expect(onValueChange).not.toHaveBeenCalled();
			expect(name).not.toHaveAttribute("aria-invalid");
			expect(name).not.toHaveAttribute("data-dirty");
			expect(screen.queryByTestId("name-error")).toBe(null);
			expect(screen.queryByTestId("email-error")).toBe(null);
			expect(screen.getByTestId("email")).not.toHaveAttribute("aria-invalid");
		});
	});

	describe("hydration", () => {
		it("hydrates a Form with Fields without warnings, keeping ids and server errors", async () => {
			const formHtml = await renderOnServer(new URL("./fixtures/form-ssr.svelte", import.meta.url));
			let form: HTMLFormElement | null = null;
			const { before, after } = ssrHydration(FormSsr, {}, formHtml, (container) => {
				form = container.querySelector("form");
				expect(container.querySelector('[data-testid="error-email"]')).toHaveTextContent(
					"Email is already taken",
				);
				expect(container.querySelector('[data-testid="control-email"]')).toHaveAttribute(
					"aria-invalid",
					"true",
				);
			});

			expect(form).toHaveAttribute("novalidate");
			const ids = (snapshot: typeof before) =>
				snapshot.filter(({ id }) => id).map(({ tag, id }) => `${tag}#${id}`);
			expect(ids(before).length).toBeGreaterThan(3);
			expect(ids(after)).toEqual(ids(before));
			expect(after.find(({ tag }) => tag === "form")).toEqual(
				before.find(({ tag }) => tag === "form"),
			);
		});
	});
});
