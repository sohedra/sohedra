// The accessibility tree of Form on a page, untouched, with server errors and after a submit that
// fails validation, and the axe checks for each state.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import { expectNoAxeViolations } from "../../kit/kit-axe.js";
import FormPage from "./fixtures/form-page.svelte";

const SERVER_ERRORS = { email: ["Unknown domain", "Too long"] };

describe("Form accessibility tree", () => {
	it("shows the fields named by their labels, untouched", async () => {
		const screen = await render(FormPage, { errors: {} });
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- text: Email
			- textbox "Email": ada@example.com
			- text: Name
			- textbox "Name"
			- button "Submit"
		`);
	});

	it("shows the server errors beside their fields", async () => {
		const screen = await render(FormPage, { errors: SERVER_ERRORS });
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- text: Email
			- textbox "Email": ada@example.com
			- list:
			  - listitem: Unknown domain
			  - listitem: Too long
			- text: Name
			- textbox "Name"
			- button "Submit"
		`);
	});

	it("shows the error of a submit that fails validation", async () => {
		const screen = await render(FormPage, { errors: {} });
		await userEvent.click(screen.getByRole("button", { name: "Submit" }));
		await expect
			.element(screen.getByRole("textbox", { name: "Name" }))
			.toHaveAttribute("aria-invalid", "true");
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- text: Email
			- textbox "Email": ada@example.com
			- text: Name
			- textbox "Name"
			- text: Enter your name.
			- button "Submit"
		`);
	});
});

describe("Form axe", () => {
	it("has no violations untouched", async () => {
		const screen = await render(FormPage, { errors: {} });
		await expect.element(screen.getByRole("textbox", { name: "Name" })).toBeInTheDocument();
		await expectNoAxeViolations();
	});

	it("has no violations with server errors shown", async () => {
		const screen = await render(FormPage, { errors: SERVER_ERRORS });
		await expect.element(screen.getByText("Too long")).toBeVisible();
		await expectNoAxeViolations();
	});

	it("has no violations after a submit fails validation", async () => {
		const screen = await render(FormPage, { errors: {} });
		await userEvent.click(screen.getByRole("button", { name: "Submit" }));
		await expect
			.element(screen.getByRole("textbox", { name: "Name" }))
			.toHaveAttribute("aria-invalid", "true");
		await expectNoAxeViolations();
	});
});
