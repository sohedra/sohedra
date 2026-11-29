// Dialog with every part on a page, in each state a user meets it in: no axe violations, and the
// accessibility tree.

import { beforeEach, describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { expectNoAxeViolations } from "../../kit/kit-axe.js";
import { liftPopups } from "../../kit/kit-style.js";
import DialogPage from "./fixtures/dialog-page.svelte";

// A page's styles put each popup above its modal backdrop.
beforeEach(() => {
	liftPopups();
});

describe("Dialog axe", () => {
	it("has no violations closed", async () => {
		await render(DialogPage);
		await expect.element(page.getByRole("button", { name: "Edit profile" })).toBeVisible();
		await expectNoAxeViolations();
	});

	it.each([
		["modal, with a backdrop", { modal: true }],
		["trapping focus without being modal", { modal: "trap-focus" as const }],
		["non-modal", { modal: false }],
	])("has no violations open %s", async (_name, props) => {
		await render(DialogPage, props);
		await userEvent.click(page.getByRole("button", { name: "Edit profile" }));
		await expect.element(page.getByRole("dialog", { name: "Edit profile" })).toBeVisible();
		await expectNoAxeViolations();
	});

	it("has no violations with a nested dialog open", async () => {
		await render(DialogPage, { nested: true });
		await userEvent.click(page.getByRole("button", { name: "Edit profile" }));
		await userEvent.click(page.getByRole("button", { name: "Confirm" }));
		await expect.element(page.getByRole("dialog", { name: "Are you sure?" })).toBeVisible();
		await expectNoAxeViolations();
	});

	it("has no violations once closed again", async () => {
		await render(DialogPage);
		await userEvent.click(page.getByRole("button", { name: "Edit profile" }));
		await userEvent.click(page.getByRole("button", { name: "Close" }));
		await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
		await expectNoAxeViolations();
	});
});

describe("Dialog accessibility tree", () => {
	it("shows the closed trigger", async () => {
		await render(DialogPage);
		await expect.element(page.getByRole("button", { name: "Edit profile" })).toBeVisible();
		await expect.element(page.elementLocator(document.body)).toMatchAriaInlineSnapshot(`
			- main:
			  - heading "Account" [level=1]
			  - paragraph: Page content behind the dialog.
			  - button "Edit profile"
		`);
	});

	it("shows only the dialog while a modal one is open", async () => {
		await render(DialogPage, { modal: true });
		await userEvent.click(page.getByRole("button", { name: "Edit profile" }));
		await expect.element(page.getByRole("dialog")).toBeVisible();
		await expect.element(page.elementLocator(document.body)).toMatchAriaInlineSnapshot(`
			- dialog "Edit profile":
			  - heading "Edit profile" [level=2]
			  - paragraph: Changes are saved when you close.
			  - text: Name
			  - textbox "Name"
			  - button "Close"
		`);
	});

	it("shows the page beside a non-modal dialog", async () => {
		await render(DialogPage, { modal: false });
		await userEvent.click(page.getByRole("button", { name: "Edit profile" }));
		await expect.element(page.getByRole("dialog")).toBeVisible();
		await expect.element(page.elementLocator(document.body)).toMatchAriaInlineSnapshot(`
			- main:
			  - heading "Account" [level=1]
			  - paragraph: Page content behind the dialog.
			  - button "Edit profile" [expanded]
			  - dialog "Edit profile":
			    - heading "Edit profile" [level=2]
			    - paragraph: Changes are saved when you close.
			    - text: Name
			    - textbox "Name"
			    - button "Close"
		`);
	});
});
