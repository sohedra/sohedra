// CheckboxGroup in a Form: the values onFormSubmit and validators get (disabled, unmounted,
// duplicate, moved and other-form checkboxes, parent checkboxes), native form data, required
// checkboxes, validation once its checkboxes unmount, and a form reset.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type { Form } from "#lib/components/form/index.js";

import type { CheckboxSpec } from "./fixtures/checkbox-group-demo.svelte";
import CheckboxGroupInForm from "./fixtures/checkbox-group-in-form.svelte";

/** Checkboxes with these props, each in a Field.Item when `item`. */
const boxes = (list: Array<Record<string, unknown>>, extra: Partial<CheckboxSpec> = {}) =>
	list.map((props) => ({ ...extra, props }));

const submit = () => userEvent.click(page.getByText("Submit"));

const required = { match: "valueMissing" as const, text: "required" };

describe("CheckboxGroup", () => {
	describe("in a Form", () => {
		describe("the values it submits", () => {
			it("hold only enabled checkboxes, while its validator gets the whole value", async () => {
				const handleSubmit = vi.fn();
				const validateGroup = vi.fn((_value: unknown, _formValues: Form.Values) => null);
				const validateOther = vi.fn((_value: unknown, _formValues: Form.Values) => null);
				const checkboxes = (disabled: boolean) => [
					{ props: { value: "apple" } },
					{ props: { value: "banana", disabled } },
				];
				const screen = await render(CheckboxGroupInForm, {
					form: { onFormSubmit: handleSubmit },
					field: { name: "fruits", validate: validateGroup },
					otherField: { validate: validateOther },
					group: { defaultValue: ["apple", "banana"] },
					checkboxes: checkboxes(true),
				});

				await submit();

				expect(validateGroup).toHaveBeenLastCalledWith(["apple", "banana"], {
					fruits: ["apple"],
					other: "value",
				});
				expect(validateOther.mock.lastCall?.[1].fruits).toEqual(["apple"]);
				expect(handleSubmit.mock.lastCall?.[0].fruits).toEqual(["apple"]);

				await screen.rerender({ checkboxes: checkboxes(false) });
				await submit();

				expect(validateGroup).toHaveBeenLastCalledWith(["apple", "banana"], {
					fruits: ["apple", "banana"],
					other: "value",
				});
				expect(validateOther.mock.lastCall?.[1].fruits).toEqual(["apple", "banana"]);
				expect(handleSubmit.mock.lastCall?.[0].fruits).toEqual(["apple", "banana"]);
			});

			it("leave out an unmounted checkbox, which is checked again once it mounts", async () => {
				const handleSubmit = vi.fn();
				const both = [
					{ key: "apple", props: { value: "apple" } },
					{ key: "banana", props: { value: "banana", "data-testid": "banana" } },
				];
				const screen = await render(CheckboxGroupInForm, {
					form: { onFormSubmit: handleSubmit },
					field: { name: "fruits" },
					group: { defaultValue: ["apple", "banana"] },
					checkboxes: both,
				});

				await screen.rerender({ checkboxes: both.slice(0, 1) });
				await submit();
				expect(handleSubmit.mock.lastCall?.[0]).toEqual({ fruits: ["apple"] });

				await screen.rerender({ checkboxes: both });
				await expect.element(screen.getByTestId("banana")).toHaveAttribute("aria-checked", "true");

				await submit();
				expect(handleSubmit.mock.lastCall?.[0]).toEqual({ fruits: ["apple", "banana"] });
			});

			it("use the field's name as the value of a checkbox without one", async () => {
				const handleSubmit = vi.fn();
				await render(CheckboxGroupInForm, {
					form: { onFormSubmit: handleSubmit },
					field: { name: "fruits" },
					group: { defaultValue: ["fruits"] },
					checkboxes: [{}],
				});

				await submit();

				expect(handleSubmit.mock.lastCall?.[0]).toEqual({ fruits: ["fruits"] });
			});

			it("follow an update that removes checkboxes sharing a value, before a submit after it", async () => {
				const handleSubmit = vi.fn();
				const all = [
					{ key: "one", props: { value: "one" } },
					{ key: "two", props: { value: "two" } },
					{ key: "two-again", props: { value: "two" } },
				];
				const screen = await render(CheckboxGroupInForm, {
					form: { onFormSubmit: handleSubmit },
					field: { name: "items" },
					group: { defaultValue: ["one", "two"] },
					checkboxes: all,
				});

				await screen.rerender({ checkboxes: [all[1]!] });
				screen.getByText("Submit").element().closest("form")!.requestSubmit();

				expect(handleSubmit.mock.lastCall?.[0]).toEqual({ items: ["two"] });
			});

			it("leave out a checkbox that belongs to another form", async () => {
				const handleSubmit = vi.fn();
				await render(CheckboxGroupInForm, {
					externalForm: true,
					form: { onFormSubmit: handleSubmit },
					field: { name: "fruits" },
					group: { defaultValue: ["apple", "banana"] },
					checkboxes: [
						{ props: { value: "apple" } },
						{ props: { value: "banana", form: "external-form" } },
					],
				});

				await submit();

				expect(handleSubmit.mock.lastCall?.[0]).toEqual({ fruits: ["apple"] });
			});

			it("take a checkbox moved out of the form element, which native form data doesn't", async () => {
				const handleSubmit = vi.fn();
				const portalContainer = document.body.appendChild(document.createElement("div"));
				try {
					await render(CheckboxGroupInForm, {
						form: { onFormSubmit: handleSubmit },
						field: { name: "fruits" },
						group: { defaultValue: ["apple"] },
						checkboxes: [{ props: { value: "apple" }, portal: portalContainer }],
					});

					await submit();

					// Field registration is context-driven, so a moved checkbox with no `form` of its own
					// still gives its value to `onFormSubmit`, like other field controls.
					expect(handleSubmit.mock.lastCall?.[0]).toEqual({ fruits: ["apple"] });
				} finally {
					portalContainer.remove();
				}
			});

			it("take a group moved out of the form element", async () => {
				const handleSubmit = vi.fn();
				const portalContainer = document.body.appendChild(document.createElement("div"));
				try {
					await render(CheckboxGroupInForm, {
						form: { onFormSubmit: handleSubmit },
						field: { name: "fruits" },
						groupPortal: portalContainer,
						group: { defaultValue: ["apple", "banana"] },
						checkboxes: [
							{ props: { value: "apple" } },
							{ props: { value: "banana", disabled: true } },
						],
					});

					await submit();

					expect(handleSubmit.mock.lastCall?.[0]).toEqual({ fruits: ["apple"] });
				} finally {
					portalContainer.remove();
				}
			});

			it("take a moved checkbox whose form is the Form's id", async () => {
				const handleSubmit = vi.fn();
				const portalContainer = document.body.appendChild(document.createElement("div"));
				try {
					await render(CheckboxGroupInForm, {
						form: { id: "current-form", onFormSubmit: handleSubmit },
						field: { name: "fruits" },
						group: { defaultValue: ["apple"] },
						checkboxes: [
							{ props: { value: "apple", form: "current-form" }, portal: portalContainer },
						],
					});

					await submit();

					expect(handleSubmit.mock.lastCall?.[0]).toEqual({ fruits: ["apple"] });
				} finally {
					portalContainer.remove();
				}
			});

			it("leave out a checkbox a native fieldset disables", async () => {
				const handleSubmit = vi.fn();
				const validate = vi.fn((_value: unknown, _formValues: Form.Values) => null);
				await render(CheckboxGroupInForm, {
					form: { onFormSubmit: handleSubmit },
					field: { name: "fruits" },
					otherField: { validate },
					group: { defaultValue: ["apple", "banana"] },
					checkboxes: [
						{ props: { value: "apple" } },
						{ props: { value: "banana" }, fieldset: true },
					],
				});

				await submit();

				expect(validate.mock.lastCall?.[1].fruits).toEqual(["apple"]);
				expect(handleSubmit.mock.lastCall?.[0].fruits).toEqual(["apple"]);
			});

			it("keep a group whose checkboxes are each disabled in validation", async () => {
				const handleSubmit = vi.fn();
				const validate = vi.fn((_value: unknown, _formValues: Form.Values) => "invalid");
				await render(CheckboxGroupInForm, {
					form: { onFormSubmit: handleSubmit },
					field: { name: "fruits", validate },
					group: { defaultValue: [] },
					checkboxes: boxes([
						{ value: "apple", disabled: true },
						{ value: "banana", disabled: true },
					]),
				});

				await submit();

				expect(validate).toHaveBeenCalledTimes(1);
				expect(handleSubmit).not.toHaveBeenCalled();
			});

			it("hold every child but no parent checkbox in the native form data", async () => {
				const allValues = ["fuji-apple", "gala-apple", "granny-smith-apple"];
				const onSubmit = vi.fn((event: SubmitEvent) =>
					new FormData(event.currentTarget as HTMLFormElement).getAll("apple"),
				);
				const screen = await render(CheckboxGroupInForm, {
					form: { onsubmit: onSubmit },
					field: { name: "apple" },
					binding: true,
					initial: ["fuji-apple", "gala-apple"],
					group: { allValues },
					checkboxes: [
						{ item: true, props: { parent: true } },
						...allValues.map((value) => ({ item: true, props: { value } })),
					],
				});
				const checkboxes = screen.getByRole("checkbox");
				const parentCheckbox = checkboxes.nth(0);

				await expect.element(parentCheckbox).toHaveAttribute("aria-checked", "mixed");

				await userEvent.click(checkboxes.nth(3));

				await expect.element(parentCheckbox).toHaveAttribute("aria-checked", "true");

				await submit();
				expect(onSubmit.mock.results.at(-1)?.value).toEqual(allValues);
			});

			it("are submitted only while its field has a name", async () => {
				const handleSubmit = vi.fn();
				const screen = await render(CheckboxGroupInForm, {
					form: { onFormSubmit: handleSubmit },
					field: { name: "fruits" as string | undefined },
					group: { defaultValue: ["apple"] },
					checkboxes: [
						{ item: true, props: { value: "apple" } },
						{ item: true, props: { value: "banana" } },
					],
				});

				await submit();

				expect(handleSubmit).toHaveBeenCalledTimes(1);
				expect(handleSubmit.mock.lastCall?.[0]).toEqual({ fruits: ["apple"] });

				await screen.rerender({ field: { name: undefined } });
				await submit();

				expect(handleSubmit).toHaveBeenCalledTimes(2);
				expect(handleSubmit.mock.lastCall?.[0]).toEqual({});
			});
		});

		it("gives the native form data each checked checkbox's value", async () => {
			const onSubmit = vi.fn((event: SubmitEvent) =>
				new FormData(event.currentTarget as HTMLFormElement).getAll("apple"),
			);
			await render(CheckboxGroupInForm, {
				form: { onsubmit: onSubmit },
				field: { name: "apple" },
				group: { defaultValue: ["fuji-apple", "gala-apple"] },
				checkboxes: ["fuji-apple", "gala-apple", "granny-smith-apple"].map((value) => ({
					item: true,
					props: { value },
				})),
			});

			await userEvent.click(page.getByRole("button"));

			expect(onSubmit.mock.results.at(-1)?.value).toEqual(["fuji-apple", "gala-apple"]);
		});

		it("is validated as a group on submit", async () => {
			const validateSpy = vi.fn();
			await render(CheckboxGroupInForm, {
				field: { name: "apple", validate: validateSpy },
				group: { defaultValue: ["fuji-apple", "gala-apple"] },
				checkboxes: ["fuji-apple", "gala-apple", "granny-smith-apple"].map((value) => ({
					item: true,
					props: { value },
				})),
			});

			await userEvent.click(page.getByRole("button"));
			expect(validateSpy.mock.calls.length).toBe(1);
			expect(validateSpy.mock.calls[0]![0]).toEqual(["fuji-apple", "gala-apple"]);
		});

		describe("with required checkboxes", () => {
			it("keeps the required error while another required checkbox is unchecked", async () => {
				await render(CheckboxGroupInForm, {
					field: { name: "protocols" },
					errors: [required],
					group: { defaultValue: [] },
					checkboxes: boxes(
						[
							{ value: "http", "data-testid": "checkbox", required: true },
							{ value: "https", "data-testid": "checkbox", required: true },
						],
						{ item: true },
					),
				});
				const checkboxes = page.getByTestId("checkbox");

				await submit();
				await expect.element(page.getByTestId("error")).toHaveTextContent("required");

				// Checking only one of the two required checkboxes must not clear the error.
				await userEvent.click(checkboxes.nth(1));
				await submit();
				await expect.element(page.getByTestId("error")).toHaveTextContent("required");

				await userEvent.click(checkboxes.nth(0));
				await submit();
				await expect.poll(() => page.getByTestId("error").query()).toBe(null);
			});

			it("leaves a disabled required checkbox out of validation", async () => {
				await render(CheckboxGroupInForm, {
					field: { name: "protocols" },
					errors: [required],
					group: { defaultValue: [] },
					checkboxes: boxes(
						[
							{ value: "https", "data-testid": "cb-enabled", required: true },
							{ value: "http", "data-testid": "cb-disabled", required: true, disabled: true },
						],
						{ item: true },
					),
				});

				await submit();
				await expect.element(page.getByTestId("error")).toHaveTextContent("required");

				// A disabled checkbox is exempt from constraint validation, so checking the only enabled
				// required checkbox is enough to satisfy the field.
				await userEvent.click(page.getByTestId("cb-enabled"));
				await submit();
				await expect.poll(() => page.getByTestId("error").query()).toBe(null);
			});

			it("keeps validating the required checkbox left after a checked one unmounts", async () => {
				const both = boxes(
					[
						{ value: "http", "data-testid": "checkbox-http", required: true },
						{ value: "https", "data-testid": "checkbox-https", required: true },
					],
					{ item: true },
				).map((spec, index) => ({ ...spec, key: String(index) }));
				const screen = await render(CheckboxGroupInForm, {
					field: { name: "protocols" },
					errors: [required],
					group: { defaultValue: [] },
					checkboxes: both,
				});

				await submit();
				await expect.element(screen.getByTestId("error")).toHaveTextContent("required");

				await userEvent.click(screen.getByTestId("checkbox-https"));
				await screen.rerender({ checkboxes: both.slice(0, 1) });
				await submit();
				await expect.element(screen.getByTestId("error")).toHaveTextContent("required");

				// Checking the remaining required checkbox satisfies the field.
				await userEvent.click(screen.getByTestId("checkbox-http"));
				await submit();
				await expect.poll(() => screen.getByTestId("error").query()).toBe(null);
			});

			it("ignores a required checkbox that belongs to another form", async () => {
				const handleSubmit = vi.fn();
				await render(CheckboxGroupInForm, {
					externalForm: true,
					form: { onFormSubmit: handleSubmit },
					field: { name: "group" },
					group: { defaultValue: [] },
					checkboxes: boxes([
						{ value: "external", form: "external-form", required: true },
						{ value: "current" },
					]),
				});

				await submit();

				expect(handleSubmit).toHaveBeenCalledOnce();
			});

			it("stops validating a required checkbox once it belongs to another form", async () => {
				const handleSubmit = vi.fn();
				const checkboxes = (external: boolean) =>
					boxes([
						{ value: "checkbox", form: external ? "external-form" : undefined, required: true },
					]);
				const screen = await render(CheckboxGroupInForm, {
					externalForm: true,
					form: { onFormSubmit: handleSubmit },
					field: { name: "group" },
					group: { defaultValue: [] },
					checkboxes: checkboxes(false),
				});

				await submit();
				expect(handleSubmit).not.toHaveBeenCalled();

				await screen.rerender({ checkboxes: checkboxes(true) });
				await submit();

				expect(handleSubmit).toHaveBeenCalledOnce();
			});

			it("ignores a required checkbox moved into another form without a form of its own", async () => {
				const handleSubmit = vi.fn();
				const externalForm = document.body.appendChild(document.createElement("form"));
				try {
					await render(CheckboxGroupInForm, {
						form: { onFormSubmit: handleSubmit },
						field: { name: "group" },
						group: { defaultValue: [] },
						checkboxes: [{ props: { value: "external", required: true }, portal: externalForm }],
					});

					await submit();

					expect(handleSubmit).toHaveBeenCalledOnce();
				} finally {
					externalForm.remove();
				}
			});

			it("lets the form submit once every required checkbox unmounts", async () => {
				const handleSubmit = vi.fn();
				const screen = await render(CheckboxGroupInForm, {
					form: { onFormSubmit: handleSubmit },
					field: { name: "group" },
					group: { defaultValue: [] },
					checkboxes: boxes([{ value: "one", required: true, "data-testid": "checkbox" }]),
				});

				await submit();
				expect(handleSubmit).not.toHaveBeenCalled();

				await screen.rerender({ checkboxes: [] });
				await submit();

				expect(handleSubmit).toHaveBeenCalledOnce();
			});
		});

		describe("once every checkbox unmounts", () => {
			it("still runs the field's validator, which blocks the submit", async () => {
				const handleSubmit = vi.fn();
				const validate = vi.fn((value: unknown) =>
					(value as string[]).length > 0 ? null : "required",
				);
				const screen = await render(CheckboxGroupInForm, {
					form: { onFormSubmit: handleSubmit },
					field: { name: "group", validate },
					group: { defaultValue: [] },
					checkboxes: boxes([{ value: "one", "data-testid": "checkbox" }]),
				});

				await screen.rerender({ checkboxes: [] });

				validate.mockClear();
				await submit();

				// The validator still runs against the kept value and blocks the submit, though no
				// checkbox is mounted to carry a native constraint.
				expect(validate).toHaveBeenCalled();
				expect(handleSubmit).not.toHaveBeenCalled();
			});
		});

		it("goes back to defaultValue on a form reset, without calling onValueChange", async () => {
			const onValueChange = vi.fn();
			const submitSpy = vi.fn((event: SubmitEvent) =>
				new FormData(event.currentTarget as HTMLFormElement).get("fruits"),
			);
			const screen = await render(CheckboxGroupInForm, {
				form: { onsubmit: submitSpy },
				reset: true,
				field: { name: "fruits" },
				group: { defaultValue: ["apple"], onValueChange },
				checkboxes: [
					{ props: { value: "apple", "data-testid": "apple" } },
					{ props: { value: "banana", "data-testid": "banana" } },
				],
			});

			await userEvent.click(screen.getByTestId("banana"));
			await userEvent.click(screen.getByTestId("apple"));
			expect(onValueChange).toHaveBeenCalledTimes(2);

			await userEvent.click(screen.getByText("Reset"));

			await expect.element(screen.getByTestId("apple")).toHaveAttribute("aria-checked", "true");
			await expect.element(screen.getByTestId("banana")).toHaveAttribute("aria-checked", "false");
			await expect.element(screen.getByRole("group")).not.toHaveAttribute("data-dirty");
			expect(onValueChange).toHaveBeenCalledTimes(2);

			await submit();
			expect(submitSpy.mock.results.at(-1)?.value).toBe("apple");
		});

		it("describes each checkbox by the form's error after its own description", async () => {
			const screen = await render(CheckboxGroupInForm, {
				form: { errors: { group: "error" } },
				field: { name: "group" },
				errors: [{}],
				group: { defaultValue: ["one"] },
				checkboxes: [
					{ item: true, props: { value: "one" }, description: "Description" },
					{ item: true, props: { value: "two" } },
				],
			});
			const error = screen.getByTestId("error");
			expect(error.query()).not.toBe(null);

			const checkbox1 = screen.getByRole("checkbox").nth(0).element();
			expect(checkbox1.getAttribute("aria-describedby")).toContain(
				error.element().getAttribute("id"),
			);
			expect(checkbox1.getAttribute("aria-describedby")).toContain(
				screen.getByText("Description").element().getAttribute("id"),
			);
		});
	});
});
