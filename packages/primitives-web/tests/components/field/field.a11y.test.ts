// The accessibility tree of Field on a page, in each state a user meets it in, and the axe checks
// for each state: valid, invalid with its error shown, disabled, required, and once native
// validation fails.

import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import { expectNoAxeViolations } from "../../kit/kit-axe.js";
import FieldPage from "./fixtures/field-page.svelte";

describe("Field accessibility tree", () => {
	it("shows each control named by its label, with its description and error", async () => {
		const screen = await render(FieldPage);
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- text: Email
			- textbox "Email": ada@example.com
			- paragraph: We never share it.
			- text: Enter a valid email. News
			- switch "News"
		`);
	});

	it("shows an invalid field as the valid one: the tree holds no invalid state", async () => {
		const screen = await render(FieldPage, { invalid: true });
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- text: Email
			- textbox "Email": ada@example.com
			- paragraph: We never share it.
			- text: Enter a valid email. News
			- switch "News"
		`);
	});

	it("shows the disabled state", async () => {
		const screen = await render(FieldPage, { disabled: true });
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- text: Email
			- textbox "Email" [disabled]: ada@example.com
			- paragraph: We never share it.
			- text: Enter a valid email. News
			- switch "News" [disabled]
		`);
	});

	it("shows a required field as the valid one: the tree holds no required state", async () => {
		const screen = await render(FieldPage, { required: true });
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- text: Email
			- textbox "Email": ada@example.com
			- paragraph: We never share it.
			- text: Enter a valid email. News
			- switch "News"
		`);
	});
});

describe("Field axe", () => {
	it.each([
		["valid", {}],
		["invalid, with the error shown", { invalid: true }],
		["disabled", { disabled: true }],
		["required", { required: true }],
	])("has no violations %s", async (_name, props) => {
		const screen = await render(FieldPage, props);
		await expect.element(screen.getByRole("textbox", { name: "Email" })).toBeInTheDocument();
		await expectNoAxeViolations();
	});

	it("passes axe once native validation fails", async () => {
		const screen = await render(FieldPage, { required: true });
		const input = screen.getByRole("textbox", { name: "Email" });
		await userEvent.click(input);
		await userEvent.tab();
		await expect.element(screen.getByText("Enter a valid email.")).toBeVisible();
		await expectNoAxeViolations();
	});
});
