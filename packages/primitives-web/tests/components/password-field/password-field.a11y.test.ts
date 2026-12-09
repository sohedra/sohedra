// The accessibility tree of PasswordField on a page, in each state a user meets it in, and the axe
// checks for each state: hidden, revealed, disabled, and in an invalid field.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";

import { expectNoAxeViolations } from "../../kit/kit-axe.js";
import PasswordFieldPage from "./fixtures/password-field-page.svelte";

describe("PasswordField accessibility tree", () => {
	it("shows the input named by its label and the toggle's pressed state", async () => {
		const screen = await render(PasswordFieldPage);
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- text: Password
			- textbox "Password"
			- button "Show password"
		`);
	});

	it("shows a revealed password as a pressed toggle", async () => {
		const screen = await render(PasswordFieldPage, { defaultRevealed: true });
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- text: Password
			- textbox "Password"
			- button "Show password" [pressed]
		`);
	});

	it("shows the disabled state", async () => {
		const screen = await render(PasswordFieldPage, { disabled: true });
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- text: Password
			- textbox "Password" [disabled]
			- button "Show password" [disabled]
		`);
	});
});

describe("PasswordField axe", () => {
	it.each([
		["hidden", {}],
		["revealed", { defaultRevealed: true }],
		["disabled", { disabled: true }],
		["invalid", { invalid: true }],
	])("has no violations %s", async (_name, props) => {
		const screen = await render(PasswordFieldPage, props);
		await expect.element(screen.getByRole("button", { name: "Show password" })).toBeInTheDocument();
		await expectNoAxeViolations();
	});
});
