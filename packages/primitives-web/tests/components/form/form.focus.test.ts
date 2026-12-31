// Which field Form focuses: the first invalid one when a submit is blocked or when errors arrive
// after a submit, kept as fields change, reorder or sit in shadow roots, and none for errors that
// arrive without a submit.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import FormFields, { type FieldSpec } from "./fixtures/form-fields.svelte";
import FormServerErrors from "./fixtures/form-server-errors.svelte";

/** Fields "First" and "Second", each with a Field.Error `<name>-error`. */
const fields: FieldSpec[] = ["first", "second"].map((name) => ({
	root: { name },
	label: name === "first" ? "First" : "Second",
	error: { testid: `${name}-error` },
}));

/** The Form of `props`, with its fields "First" and "Second" and its Submit button. */
async function setup(props: Record<string, unknown>) {
	const screen = await render(FormFields, props);
	return {
		screen,
		first: screen.getByRole("textbox", { name: "First" }),
		second: screen.getByRole("textbox", { name: "Second" }),
		submit: screen.getByRole("button", { name: "Submit" }),
	};
}

describe("Form", () => {
	describe("on a blocked submit", () => {
		it("focuses the first invalid field across custom and native validation", async () => {
			const onFormSubmit = vi.fn();
			const select = vi.spyOn(HTMLInputElement.prototype, "select");

			try {
				const screen = await render(FormFields, {
					form: { onFormSubmit },
					fields: [
						{ root: { name: "custom", validate: () => "custom error" }, label: "Custom" },
						{
							root: { name: "native" },
							label: "Native",
							controls: [{ props: { required: true } }],
						},
					],
				});

				await userEvent.click(screen.getByRole("button", { name: "Submit" }));

				await expect.element(screen.getByRole("textbox", { name: "Custom" })).toHaveFocus();
				expect(onFormSubmit).not.toHaveBeenCalled();
				expect(select).toHaveBeenCalledTimes(1);
			} finally {
				select.mockRestore();
			}
		});

		it("focuses the first field the server marks invalid, and only on submit", async () => {
			const screen = await render(FormServerErrors);
			const name = screen.getByRole("textbox", { name: "Name" });
			const age = screen.getByRole("textbox", { name: "Age" });
			const submit = screen.getByRole("button", { name: "Submit" });

			await userEvent.click(submit);

			await expect.element(name).toHaveFocus();

			await userEvent.fill(name, "John");

			await expect.element(age).not.toHaveFocus();

			await userEvent.click(submit);

			await expect.element(age).toHaveFocus();

			await userEvent.fill(age, "42");

			await userEvent.click(submit);

			await expect.element(age).not.toHaveFocus();
		});

		it("does not swap focus on a change after two submits", async () => {
			const screen = await render(FormServerErrors);
			const name = screen.getByRole("textbox", { name: "Name" });
			const age = screen.getByRole("textbox", { name: "Age" });
			const submit = screen.getByRole("button", { name: "Submit" });

			await userEvent.click(submit);

			await expect.element(name).toHaveFocus();

			await userEvent.click(submit);

			await userEvent.fill(name, "John");

			await expect.element(age).not.toHaveFocus();
		});
	});

	describe("with checkbox fields", () => {
		/** A field `name` whose control is a required checkbox with that test id. */
		const checkboxField = (name: string, extra: Partial<FieldSpec> = {}): FieldSpec => ({
			root: { name },
			controls: [{ kind: "checkbox", props: { required: true, "data-testid": name } }],
			...extra,
		});

		it("keeps focusing the first invalid field after its control's value changes", async () => {
			const screen = await render(FormFields, {
				fields: ["a", "b"].map((name) => checkboxField(name)),
			});
			const submit = screen.getByRole("button", { name: "Submit" });
			const checkboxA = screen.getByTestId("a");

			await userEvent.click(submit);
			await expect.element(checkboxA).toHaveFocus();

			// Toggling the checkbox updates its field control registration.
			await userEvent.click(checkboxA);
			await userEvent.click(checkboxA);

			await userEvent.click(submit);
			await expect.element(checkboxA).toHaveFocus();
		});

		// Each field is moved into its own shadow root, so neither is in document order with the other.
		it("keeps focusing by registration order across fields in separate shadow roots", async () => {
			const hosts = [document.createElement("div"), document.createElement("div")];
			const containers = hosts.map((host) => {
				const container = document.createElement("div");
				host.attachShadow({ mode: "open" }).append(container);
				return container;
			});
			document.body.append(...hosts);

			try {
				const screen = await render(FormFields, {
					fields: [
						checkboxField("a", { portal: containers[0] }),
						checkboxField("b", { portal: containers[1] }),
					],
				});
				const firstRoot = hosts[0]!.shadowRoot!;
				const checkboxA = firstRoot.querySelector<HTMLElement>('[data-testid="a"]')!;
				const submit = screen.getByRole("button", { name: "Submit" });

				await userEvent.click(submit);
				await expect.poll(() => firstRoot.activeElement).toBe(checkboxA);

				await userEvent.click(page.elementLocator(checkboxA));
				await userEvent.click(page.elementLocator(checkboxA));
				await userEvent.click(submit);

				await expect.poll(() => firstRoot.activeElement).toBe(checkboxA);
				await screen.unmount();
			} finally {
				for (const host of hosts) {
					host.remove();
				}
			}
		});

		it("focuses the first invalid field in document order once keyed fields are reordered", async () => {
			const fieldFor = (name: string): FieldSpec => ({ key: name, ...checkboxField(name) });
			const screen = await render(FormFields, { fields: [fieldFor("a"), fieldFor("b")] });
			const first = screen.getByTestId("a").element();

			// A keyed reorder moves the DOM nodes without mounting them again, so the registration
			// order keeps the first order while the DOM order flips.
			await screen.rerender({ fields: [fieldFor("b"), fieldFor("a")] });
			expect(screen.getByTestId("a").element()).toBe(first);

			await userEvent.click(screen.getByRole("button", { name: "Submit" }));
			await expect.element(screen.getByTestId("b")).toHaveFocus();
		});
	});

	describe("when errors arrive after a submit", () => {
		it("focuses the first replaced field, and a change clears only that field's error", async () => {
			const { screen, first, submit } = await setup({
				fields,
				form: {
					onFormSubmit: () => {
						// Errors without a prototype: only their own properties name fields.
						const nextErrors = Object.create(null) as Record<string, string>;
						nextErrors.first = "First error";
						nextErrors.second = "Second error";
						void Promise.resolve().then(() =>
							screen.rerender({ form: { errors: nextErrors, onFormSubmit: () => {} } }),
						);
					},
				},
			});

			await userEvent.click(submit);
			await expect.element(first).toHaveFocus();
			await expect.element(screen.getByTestId("first-error")).toHaveTextContent("First error");
			await expect.element(screen.getByTestId("second-error")).toHaveTextContent("Second error");

			await userEvent.type(first, "a");

			await expect.poll(() => screen.getByTestId("first-error").query()).toBe(null);
			await expect.element(screen.getByTestId("second-error")).toHaveTextContent("Second error");
		});

		it("focuses the first invalid field in document order", async () => {
			const { screen, first, submit } = await setup({ fields, form: { onFormSubmit: () => {} } });

			// A script's click: a real one would focus the button, and the case is that nothing
			// takes focus until the errors arrive.
			(submit.element() as HTMLElement).click();
			expect(document.body).toHaveFocus();

			await screen.rerender({
				form: { onFormSubmit: () => {}, errors: { second: "S", first: "F" } },
			});

			await expect.element(first).toHaveFocus();
			await expect.element(screen.getByTestId("first-error")).toHaveTextContent("F");
		});
	});

	it("leaves the caret of a user who types on when errors arrive after a submit", async () => {
		const { screen, second, submit } = await setup({ fields, form: { onFormSubmit: () => {} } });
		await userEvent.click(submit);
		await userEvent.fill(second, "a@b.co");
		await userEvent.keyboard("{Backspace}");
		await screen.rerender({
			form: { onFormSubmit: () => {}, errors: { first: "F", second: "S" } },
		});
		await expect.element(screen.getByTestId("first-error")).toHaveTextContent("F");

		await userEvent.keyboard("m");
		await expect.element(second).toHaveValue("a@b.cm");
		await expect.element(second).toHaveFocus();
	});

	it("doesn't move focus for errors that arrive without a submit, or a second time", async () => {
		const { screen, second, submit } = await setup({ fields, form: { onFormSubmit: () => {} } });

		await screen.rerender({ form: { onFormSubmit: () => {}, errors: { second: "S" } } });
		expect(document.body).toHaveFocus();
		await expect.element(screen.getByTestId("second-error")).toHaveTextContent("S");

		// Script clicks and blur: real input would leave focus on the button, and the case is
		// where Form itself puts focus.
		(submit.element() as HTMLElement).click();
		// Blocked: the server error keeps the field invalid, so the submit focuses it itself.
		await expect.element(second).toHaveFocus();
		(second.element() as HTMLElement).blur();

		await screen.rerender({ form: { onFormSubmit: () => {}, errors: { first: "F" } } });
		expect(document.body).toHaveFocus();
	});
});
