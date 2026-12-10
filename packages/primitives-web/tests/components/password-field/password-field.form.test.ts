// A real form submission with a revealed password: when the browser builds the form data, the
// input is a password field or has autocomplete off, for each way a page submits.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import PasswordFieldNativeForm from "./fixtures/password-field-native-form.svelte";

describe("PasswordField", () => {
	describe("a real submission", () => {
		it.each([
			{
				name: "a submit button",
				hides: true,
				submitWith: "button",
				countSubmits: false,
				controlled: false,
			},
			{
				name: "a submit button whose submit handler updates state",
				hides: true,
				submitWith: "button",
				countSubmits: true,
				controlled: false,
			},
			{
				name: "requestSubmit() in a click handler",
				hides: true,
				submitWith: "request-submit",
				countSubmits: false,
				controlled: false,
			},
			{
				name: "form.submit() in a click handler, which fires no submit event or hide",
				hides: false,
				submitWith: "submit-method",
				countSubmits: false,
				controlled: false,
			},
			{
				name: "a submit button whose submit handler updates state, with the visibility held by the app",
				hides: true,
				submitWith: "button",
				countSubmits: true,
				controlled: true,
			},
		] as const)(
			"protects the password when the form data is built after submitting through $name",
			async ({ hides, submitWith, countSubmits, controlled }) => {
				const screen = await render(PasswordFieldNativeForm, {
					iframe: true,
					submitWith,
					countSubmits,
					input: { name: "password", defaultValue: "hunter2" },
					...(controlled ? { controlled: { initial: true } } : { defaultRevealed: true }),
				});
				const input = screen.getByRole("textbox", { name: "Password" });
				await expect.element(input).toHaveAttribute("type", "text");
				const element = document.querySelector<HTMLInputElement>('input[name="password"]')!;
				// What the browser sees when it reads the form: a password field, or a text field with
				// autocomplete off.
				const seenAtFormData: string[] = [];
				element.form!.addEventListener("formdata", () => {
					seenAtFormData.push(
						element.type === "password" || element.autocomplete === "off"
							? "protected"
							: `${element.type}, ${element.autocomplete}`,
					);
				});

				// The submission loads in the iframe: after that, a hide that was coming has happened.
				const iframe = screen.container.querySelector("iframe")!;
				const submitted = new Promise((resolve) =>
					iframe.addEventListener("load", resolve, { once: true }),
				);

				await userEvent.click(screen.getByRole("button", { name: "Sign in" }));

				await expect.poll(() => seenAtFormData).toEqual(["protected"]);
				await submitted;
				await expect.element(input).toHaveAttribute("type", hides ? "password" : "text");
			},
		);
	});
});
