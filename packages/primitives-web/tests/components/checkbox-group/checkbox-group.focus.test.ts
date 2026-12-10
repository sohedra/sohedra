// Where a Form's error moves focus in a CheckboxGroup: its first checkbox, the invalid one, a
// checkbox moved out of the form, past disabled, unmounted and parent checkboxes, and on to the
// next invalid field when the group has no checkbox to take it.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type { CheckboxSpec } from "./fixtures/checkbox-group-demo.svelte";
import CheckboxGroupInForm from "./fixtures/checkbox-group-in-form.svelte";

/** Checkboxes with these props, each in a Field.Item when `item`. */
const boxes = (list: Array<Record<string, unknown>>, extra: Partial<CheckboxSpec> = {}) =>
	list.map((props) => ({ ...extra, props }));

const submit = () => userEvent.click(page.getByText("Submit"));

/** A Form whose submit sets the server error "server error" on the `group` field. */
const serverErrors = (rerender: (props: Record<string, unknown>) => Promise<void>) => ({
	onsubmit: () => {
		void rerender({ form: { errors: { group: "server error" } } });
	},
});

describe("CheckboxGroup", () => {
	describe("in a Form, on an error", () => {
		it("focuses the first checkbox when the field gets an error from the Form", async () => {
			const screen = await render(CheckboxGroupInForm, {
				field: { name: "group", "data-testid": "field" },
				errors: [{}],
				group: { defaultValue: ["one"] },
				checkboxes: boxes([{ value: "one" }, { value: "two" }], { item: true }),
			});
			await screen.rerender({ form: serverErrors(screen.rerender) });

			expect(screen.getByTestId("error").query()).toBe(null);
			await submit();

			const checkbox1 = screen.getByRole("checkbox").nth(0);
			await expect.element(checkbox1).toHaveFocus();
			await expect.element(checkbox1).toHaveAttribute("aria-invalid", "true");
			await expect.element(screen.getByTestId("error")).toHaveTextContent("server error");
		});

		it("focuses the invalid checkbox when a later one fails validation", async () => {
			await render(CheckboxGroupInForm, {
				field: { name: "group" },
				errors: [{ match: "valueMissing", text: "required" }],
				group: { defaultValue: ["one"] },
				checkboxes: boxes(
					[
						{ value: "one", "data-testid": "checkbox" },
						{ value: "two", "data-testid": "checkbox", required: true },
					],
					{ item: true },
				),
			});

			await submit();

			await expect.element(page.getByTestId("error")).toHaveTextContent("required");
			await expect.element(page.getByTestId("checkbox").nth(1)).toHaveFocus();
		});

		it("validates and focuses a required checkbox moved out of the form element", async () => {
			const handleSubmit = vi.fn();
			const portalContainer = document.body.appendChild(document.createElement("div"));
			try {
				const screen = await render(CheckboxGroupInForm, {
					form: { onFormSubmit: handleSubmit },
					field: { name: "group" },
					group: { defaultValue: [] },
					checkboxes: [
						{
							props: { value: "portaled", required: true, "data-testid": "portaled" },
							portal: portalContainer,
						},
						{ props: { value: "current" } },
					],
				});

				await submit();

				await expect.element(screen.getByTestId("portaled")).toHaveFocus();
				expect(handleSubmit).not.toHaveBeenCalled();

				await userEvent.click(screen.getByTestId("portaled"));
				await submit();

				expect(handleSubmit).toHaveBeenCalledOnce();
			} finally {
				portalContainer.remove();
			}
		});

		it("skips a checkbox a native fieldset disables", async () => {
			const screen = await render(CheckboxGroupInForm, {
				field: { name: "group" },
				errors: [{}],
				group: { defaultValue: [] },
				checkboxes: [
					{ props: { value: "disabled", "data-testid": "disabled" }, fieldset: true },
					{ props: { value: "enabled", "data-testid": "enabled" } },
				],
			});
			await screen.rerender({ form: serverErrors(screen.rerender) });

			await submit();

			await expect.element(screen.getByTestId("enabled")).toHaveFocus();
			await expect.element(screen.getByTestId("disabled")).not.toHaveFocus();
		});

		it("focuses the checkbox left when the error unmounts the first one", async () => {
			const both = [
				{ key: "one", props: { value: "one", "data-testid": "first" } },
				{ key: "two", props: { value: "two", "data-testid": "second" } },
			];
			const screen = await render(CheckboxGroupInForm, {
				field: { name: "group" },
				errors: [{}],
				group: { defaultValue: [] },
				checkboxes: both,
			});
			await screen.rerender({
				form: {
					onsubmit: () => {
						void screen.rerender({
							checkboxes: both.slice(1),
							form: { errors: { group: "server error" } },
						});
					},
				},
			});

			await submit();

			await expect.poll(() => screen.getByTestId("first").query()).toBe(null);
			await expect.element(screen.getByTestId("second")).toHaveFocus();
		});

		it("skips a checkbox disabled since an earlier error focused it", async () => {
			const checkboxes = (firstDisabled: boolean) =>
				boxes([
					{ value: "one", "data-testid": "first", disabled: firstDisabled },
					{ value: "two", "data-testid": "second" },
				]);
			const screen = await render(CheckboxGroupInForm, {
				field: { name: "group" },
				errors: [{}],
				group: { defaultValue: [] },
				checkboxes: checkboxes(false),
			});
			await screen.rerender({ form: serverErrors(screen.rerender) });

			await submit();
			await expect.element(screen.getByTestId("first")).toHaveFocus();

			await screen.rerender({ checkboxes: checkboxes(true) });
			await submit();

			await expect.element(screen.getByTestId("second")).toHaveFocus();
		});

		it("focuses the first child checkbox, not the parent checkbox", async () => {
			const screen = await render(CheckboxGroupInForm, {
				field: { name: "group" },
				errors: [{}],
				group: { defaultValue: [], allValues: ["one", "two"] },
				checkboxes: boxes([
					{ parent: true, "data-testid": "parent" },
					{ value: "one", "data-testid": "first" },
					{ value: "two" },
				]),
			});
			await screen.rerender({ form: serverErrors(screen.rerender) });

			await submit();

			await expect.element(screen.getByTestId("first")).toHaveFocus();
			await expect.element(screen.getByTestId("parent")).not.toHaveFocus();
		});

		it("focuses the next invalid field when the group has no checkbox", async () => {
			const screen = await render(CheckboxGroupInForm, {
				field: { name: "group", validate: () => "Invalid group" },
				group: { value: [] },
				otherField: { name: "email" },
				otherControl: { required: true, "data-testid": "email" },
			});
			const email = screen.getByTestId("email");

			await submit();

			// The group is invalid but has no focusable control, so focus skips to the next invalid
			// field.
			await expect.element(email).toHaveFocus();
		});

		it("focuses the next invalid field when every checkbox of the group is disabled", async () => {
			const screen = await render(CheckboxGroupInForm, {
				field: { name: "group", validate: () => "Invalid group" },
				group: { defaultValue: [] },
				checkboxes: [{ props: { value: "one", disabled: true } }],
				otherField: { name: "email" },
				otherControl: { required: true, "data-testid": "email" },
			});
			const email = screen.getByTestId("email");

			await submit();

			await expect.element(email).toHaveFocus();
		});
	});
});
