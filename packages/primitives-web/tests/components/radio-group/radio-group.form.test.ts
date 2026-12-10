// RadioGroup in a form: the native form data, an external form, a form reset, and in Sohedra's
// Form the values onFormSubmit gets (disabled radios, a native fieldset, another form, portals),
// required validation, the focus an error moves, and the error's links.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type { RadioSpec } from "./fixtures/radio-group-demo.svelte";
import RadioGroupInForm from "./fixtures/radio-group-in-form.svelte";

/** A radio with `value`, test id `testid` and these props. */
function radio(value: unknown, testid?: string, props: Record<string, unknown> = {}): RadioSpec {
	return { props: { value, "data-testid": testid, ...props } };
}

const formOf = () => page.getByTestId("form").element() as HTMLFormElement;

describe("RadioGroup", () => {
	describe("in a plain form", () => {
		it("submits no entry while no radio is checked, as native radios do", async () => {
			const values: Array<FormDataEntryValue | null> = [];
			const screen = await render(RadioGroupInForm, {
				nativeForm: {
					onsubmit: (event: SubmitEvent) => {
						event.preventDefault();
						values.push(new FormData(event.currentTarget as HTMLFormElement).get("test-group"));
					},
				},
				group: { name: "test-group" },
				radios: [radio("option-a"), radio("option-b")],
			});

			await userEvent.click(screen.getByRole("button"));

			expect(values).toEqual([null]);
		});

		it("has no form data entry while no radio is checked", async () => {
			await render(RadioGroupInForm, {
				nativeForm: { "data-testid": "form" },
				group: { name: "group" },
				radios: [radio("a"), radio("b"), radio("c")],
			});

			const formData = new FormData(formOf());
			expect(formData.get("group")).toBe(null);
		});

		it("has the checked radio's value as its form data entry", async () => {
			const screen = await render(RadioGroupInForm, {
				nativeForm: { "data-testid": "form" },
				group: { name: "group" },
				radios: [radio("a", "radio-a"), radio("b"), radio("c")],
			});

			await userEvent.click(screen.getByTestId("radio-a"));

			await expect.poll(() => new FormData(formOf()).get("group")).toBe("a");
		});

		it("submits its value to the form it names with form", async () => {
			const submitSpy = vi.fn((event: SubmitEvent) => {
				event.preventDefault();
				return new FormData(event.currentTarget as HTMLFormElement).get("group");
			});
			await render(RadioGroupInForm, {
				externalForm: true,
				group: { name: "group", form: "external-form", defaultValue: "b" },
				radios: [radio("a"), radio("b")],
			});
			const external = document.getElementById("external-form") as HTMLFormElement;
			external.addEventListener("submit", submitSpy);

			external.requestSubmit();

			expect(submitSpy.mock.calls.length).toBe(1);
			expect(submitSpy.mock.results.at(-1)?.value).toBe("b");
		});

		it("goes back to defaultValue on a form reset, without calling onValueChange", async () => {
			const onValueChange = vi.fn();
			const screen = await render(RadioGroupInForm, {
				nativeForm: { "data-testid": "form" },
				reset: true,
				field: { name: "fruit" },
				group: { defaultValue: "apple", onValueChange },
				radios: [radio("apple", "apple"), radio("banana", "banana")],
			});

			await userEvent.click(screen.getByTestId("banana"));
			expect(onValueChange).toHaveBeenCalledTimes(1);

			await userEvent.click(screen.getByText("Reset"));

			await expect.element(screen.getByTestId("apple")).toHaveAttribute("aria-checked", "true");
			await expect.element(screen.getByTestId("banana")).toHaveAttribute("aria-checked", "false");
			await expect.element(screen.getByRole("radiogroup")).not.toHaveAttribute("data-dirty");
			expect(onValueChange).toHaveBeenCalledTimes(1);
			expect(new FormData(formOf()).get("fruit")).toBe("apple");
		});
	});

	describe("in a Form", () => {
		it("shows the native validation error on submit", async () => {
			const screen = await render(RadioGroupInForm, {
				form: {},
				field: { name: "test", "data-testid": "field" },
				group: { name: "group", required: true },
				errors: [{ match: "valueMissing", text: "required" }],
				radios: [{ ...radio("a", "item"), item: true }],
			});

			expect(screen.getByTestId("error").query()).toBe(null);

			await userEvent.click(screen.getByText("Submit"));

			await expect.element(screen.getByTestId("error")).toHaveTextContent("required");
		});

		it("hands onFormSubmit null while no radio is checked", async () => {
			const handleSubmit = vi.fn();
			const screen = await render(RadioGroupInForm, {
				form: { onFormSubmit: handleSubmit },
				field: { name: "test" },
				group: { name: "group" },
				radios: [radio("a", "item-a"), radio("b", "item-b")],
			});

			await userEvent.click(screen.getByText("Submit"));

			expect(handleSubmit.mock.calls.length).toBe(1);
			expect(handleSubmit.mock.calls[0]![0]).toEqual({ test: null });
		});

		it("lets the form submit once every radio of a required group unmounts", async () => {
			const handleSubmit = vi.fn();
			const screen = await render(RadioGroupInForm, {
				form: { onFormSubmit: handleSubmit },
				field: { name: "choice" },
				group: { required: true },
				radios: [radio("a")],
			});

			await userEvent.click(screen.getByText("Submit"));
			expect(handleSubmit).not.toHaveBeenCalled();

			await screen.rerender({ radios: [] });
			await userEvent.click(screen.getByText("Submit"));

			expect(handleSubmit.mock.lastCall?.[0]).toEqual({ choice: null });
		});

		it("still runs the field's validator once every radio unmounts", async () => {
			const handleSubmit = vi.fn();
			const validate = vi.fn(() => "always invalid");
			const screen = await render(RadioGroupInForm, {
				form: { onFormSubmit: handleSubmit },
				field: { name: "choice", validate },
				errors: [{}],
				radios: [radio("a")],
			});

			await screen.rerender({ radios: [] });
			await userEvent.click(screen.getByText("Submit"));

			await expect.element(screen.getByTestId("error")).toHaveTextContent("always invalid");
			expect(handleSubmit).not.toHaveBeenCalled();
		});

		describe("onFormSubmit's values, as native form data has them", () => {
			const disabledA = (disabled: boolean) => ({
				form: { onFormSubmit: vi.fn(), "data-testid": "form" },
				field: { name: "test" },
				group: { name: "group", defaultValue: "a" },
				radios: [
					{ key: "a", ...radio("a", "item-a", { disabled }) },
					{ key: "b", ...radio("b", "item-b") },
				],
			});

			it("leave out a checked radio once it is disabled", async () => {
				const props = disabledA(false);
				const screen = await render(RadioGroupInForm, props);

				await screen.rerender({ radios: disabledA(true).radios });

				await expect.poll(() => new FormData(formOf()).get("test")).toBe(null);

				await userEvent.click(screen.getByText("Submit"));

				expect(props.form.onFormSubmit.mock.calls[0]![0]).toEqual({ test: null });
			});

			it("take a checked radio again once it is enabled again", async () => {
				const props = disabledA(false);
				const screen = await render(RadioGroupInForm, props);

				await screen.rerender({ radios: disabledA(true).radios });
				await expect.poll(() => new FormData(formOf()).get("test")).toBe(null);

				await screen.rerender({ radios: disabledA(false).radios });
				await expect.poll(() => new FormData(formOf()).get("test")).toBe("a");

				await userEvent.click(screen.getByText("Submit"));

				expect(props.form.onFormSubmit.mock.calls[0]![0]).toEqual({ test: "a" });
			});

			it("leave out a checked radio that starts disabled", async () => {
				const props = disabledA(true);
				const screen = await render(RadioGroupInForm, props);

				expect(new FormData(formOf()).get("test")).toBe(null);

				await userEvent.click(screen.getByText("Submit"));

				expect(props.form.onFormSubmit.mock.calls[0]![0]).toEqual({ test: null });
			});

			it("take a checked enabled radio", async () => {
				const handleSubmit = vi.fn();
				const screen = await render(RadioGroupInForm, {
					form: { onFormSubmit: handleSubmit, "data-testid": "form" },
					field: { name: "choice" },
					group: { defaultValue: "a" },
					radios: [radio("a", "item-a"), radio("b", "item-b")],
				});

				expect(new FormData(formOf()).getAll("choice")).toEqual(["a"]);

				await userEvent.click(screen.getByText("Submit"));

				expect(handleSubmit.mock.calls[0]![0]).toEqual({ choice: "a" });
			});

			it("leave out a radio disabled through its native fieldset, field and all", async () => {
				const handleSubmit = vi.fn();
				const screen = await render(RadioGroupInForm, {
					form: { onFormSubmit: handleSubmit, "data-testid": "form" },
					nativeFieldset: { disabled: true },
					field: { name: "choice" },
					group: { defaultValue: "a" },
					radios: [radio("a", "item-a"), radio("b", "item-b")],
				});

				// The radios' `disabled` property stays false; the fieldset leaves them out.
				expect(new FormData(formOf()).getAll("choice")).toEqual([]);

				await userEvent.click(screen.getByText("Submit"));

				expect(handleSubmit.mock.calls[0]![0]).toEqual({});
			});

			it("take a checked radio again once its native fieldset is enabled", async () => {
				const handleSubmit = vi.fn();
				const screen = await render(RadioGroupInForm, {
					form: { onFormSubmit: handleSubmit, "data-testid": "form" },
					nativeFieldset: { disabled: true },
					field: { name: "choice" },
					group: { defaultValue: "a" },
					radios: [radio("a"), radio("b")],
				});

				expect(new FormData(formOf()).getAll("choice")).toEqual([]);

				await screen.rerender({ nativeFieldset: { disabled: false } });
				await expect.poll(() => new FormData(formOf()).getAll("choice")).toEqual(["a"]);

				await userEvent.click(screen.getByText("Submit"));
				expect(handleSubmit.mock.calls[0]![0]).toEqual({ choice: "a" });
			});

			it("leave out a radio that belongs to another form through form", async () => {
				const handleSubmit = vi.fn();
				const screen = await render(RadioGroupInForm, {
					externalForm: true,
					form: { onFormSubmit: handleSubmit, "data-testid": "form" },
					field: { name: "choice" },
					group: { form: "external-form", defaultValue: "a" },
					radios: [radio("a", "item-a"), radio("b", "item-b")],
				});

				// The radio is associated to #external-form, so this form excludes it natively.
				expect(new FormData(formOf()).getAll("choice")).toEqual([]);

				await userEvent.click(screen.getByText("Submit"));

				expect(handleSubmit.mock.calls[0]![0]).toEqual({ choice: null });
			});

			it("take a radio moved out of the form element, which native form data doesn't", async () => {
				const handleSubmit = vi.fn();
				const portalContainer = document.body.appendChild(document.createElement("div"));
				try {
					const screen = await render(RadioGroupInForm, {
						form: { onFormSubmit: handleSubmit, "data-testid": "form" },
						field: { name: "choice" },
						group: { defaultValue: "a" },
						radios: [{ ...radio("a"), portal: portalContainer }],
					});

					// Native submission omits the moved radio since it has no DOM form association.
					expect(new FormData(formOf()).getAll("choice")).toEqual([]);

					await userEvent.click(screen.getByText("Submit"));

					// Field registration is context-driven, so the moved radio still gives its value to
					// `onFormSubmit`, like other field controls.
					expect(handleSubmit.mock.calls[0]![0]).toEqual({ choice: "a" });
				} finally {
					portalContainer.remove();
				}
			});

			it("take a group moved out of the form element", async () => {
				const handleSubmit = vi.fn();
				const portalContainer = document.body.appendChild(document.createElement("div"));
				try {
					const screen = await render(RadioGroupInForm, {
						form: { onFormSubmit: handleSubmit },
						field: { name: "choice" },
						groupPortal: portalContainer,
						group: { defaultValue: "a" },
						radios: [radio("a"), radio("b")],
					});

					await userEvent.click(screen.getByText("Submit"));

					expect(handleSubmit.mock.calls[0]![0]).toEqual({ choice: "a" });
				} finally {
					portalContainer.remove();
				}
			});

			it("hold null when a required group's checked radio is disabled, which still satisfies it", async () => {
				const handleSubmit = vi.fn();
				const screen = await render(RadioGroupInForm, {
					form: { onFormSubmit: handleSubmit, "data-testid": "form" },
					field: { name: "choice" },
					group: { required: true, defaultValue: "a" },
					errors: [{ match: "valueMissing", text: "required" }],
					radios: [radio("a", "item-a", { disabled: true }), radio("b", "item-b")],
				});

				expect(new FormData(formOf()).getAll("choice")).toEqual([]);

				await userEvent.click(screen.getByText("Submit"));

				// Natively, a disabled checked radio still satisfies its radio group's `valueMissing`
				// constraint even though its value is not submitted.
				expect(handleSubmit.mock.calls[0]![0]).toEqual({ choice: null });
				expect(screen.getByTestId("error").query()).toBe(null);
			});
		});

		it("clears its required error once a radio is chosen", async () => {
			const screen = await render(RadioGroupInForm, {
				form: {},
				field: { name: "test", "data-testid": "field" },
				group: { name: "group", required: true, "data-testid": "group" },
				errors: [{ match: "valueMissing", text: "required" }],
				radios: [radio("a", "item-a"), radio("b", "item-b")],
			});
			expect(screen.getByTestId("error").query()).toBe(null);
			const group = screen.getByTestId("group");
			const radioA = screen.getByTestId("item-a");
			const radioB = screen.getByTestId("item-b");

			await userEvent.click(screen.getByText("Submit"));

			await expect.element(screen.getByTestId("error")).toHaveTextContent("required");
			await expect.element(group).toHaveAttribute("aria-invalid", "true");
			await expect.element(radioA).toHaveAttribute("aria-invalid", "true");
			await expect.element(radioB).toHaveAttribute("aria-invalid", "true");

			await userEvent.click(radioB);

			await expect.poll(() => screen.getByTestId("error").query()).toBe(null);
			await expect.element(group).not.toHaveAttribute("aria-invalid", "true");
			await expect.element(radioA).not.toHaveAttribute("aria-invalid", "true");
			await expect.element(radioB).not.toHaveAttribute("aria-invalid", "true");
		});

		it("validates when inputRef is a function binding", async () => {
			const inputRefSpy = vi.fn();
			const screen = await render(RadioGroupInForm, {
				form: {},
				field: { name: "test" },
				inputRef: true,
				onInputRef: inputRefSpy,
				group: { name: "group", required: true },
				errors: [{ match: "valueMissing", text: "required" }],
				radios: [radio("a", "item-a"), radio("b", "item-b")],
			});

			expect(screen.getByTestId("error").query()).toBe(null);

			await userEvent.click(screen.getByText("Submit"));

			await expect.element(screen.getByTestId("error")).toHaveTextContent("required");
			expect(inputRefSpy.mock.calls.length > 0).toBe(true);
		});

		it("focuses the first enabled radio on an error when every radio started disabled", async () => {
			const radios = (disabled: boolean) => [
				{ key: "a", ...radio("a", "item-a", { disabled }) },
				{ key: "b", ...radio("b", "item-b", { disabled }) },
			];
			const screen = await render(RadioGroupInForm, {
				form: {},
				field: { name: "test" },
				group: { name: "group", required: true },
				radios: radios(true),
			});

			await screen.rerender({ radios: radios(false) });
			await userEvent.click(screen.getByText("Submit"));

			await expect.poll(() => document.activeElement).toBe(screen.getByTestId("item-a").element());
		});

		it("validates and focuses the first radio once its native fieldset is enabled", async () => {
			const screen = await render(RadioGroupInForm, {
				form: {},
				nativeFieldset: { disabled: true },
				field: { name: "test" },
				group: { required: true },
				errors: [{ match: "valueMissing", text: "required" }],
				radios: [radio("a", "item-a"), radio("b")],
			});

			await screen.rerender({ nativeFieldset: { disabled: false } });
			await userEvent.click(screen.getByText("Submit"));

			await expect.element(screen.getByText("required")).toBeVisible();
			await expect.element(screen.getByTestId("item-a")).toHaveFocus();
		});

		it("clears the form's error for its field on a change", async () => {
			const screen = await render(RadioGroupInForm, {
				form: { errors: { test: "test" } },
				field: { name: "test", "data-testid": "field" },
				group: { "data-testid": "radio-group" },
				errors: [{}],
				radios: [
					{ ...radio("a", "item-a"), item: true },
					{ ...radio("b", "item-b"), item: true },
				],
			});

			await expect.element(screen.getByTestId("error")).toHaveTextContent("test");

			await userEvent.click(screen.getByTestId("item-a"));

			await expect.poll(() => screen.getByTestId("error").query()).toBe(null);
			await expect
				.element(screen.getByTestId("radio-group"))
				.not.toHaveAttribute("aria-invalid", "true");
		});

		it("describes each radio by the error after its own description", async () => {
			const screen = await render(RadioGroupInForm, {
				form: {},
				field: { name: "test", "data-testid": "field" },
				group: { name: "group", required: true },
				errors: [{ match: "valueMissing" }],
				radios: [{ ...radio("a"), item: true, description: "description" }],
			});

			expect(screen.getByTestId("error").query()).toBe(null);

			await userEvent.click(screen.getByText("Submit"));

			const error = screen.getByTestId("error");
			await expect.element(error).toBeInTheDocument();
			const element = screen.getByRole("radio").element();
			const description = screen.getByText("description").element();
			expect(element.getAttribute("aria-describedby")).toContain(
				error.element().getAttribute("id"),
			);
			expect(element.getAttribute("aria-describedby")).toContain(description.getAttribute("id"));
		});
	});
});
