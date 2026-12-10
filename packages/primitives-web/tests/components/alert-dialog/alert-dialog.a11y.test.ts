// AlertDialog with every part on a page, closed and open: no axe violations, and the
// accessibility tree.

import { beforeEach, describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { expectNoAxeViolations } from "../../kit/kit-axe.js";
import { liftPopups } from "../../kit/kit-style.js";
import AlertDialogPage from "./fixtures/alert-dialog-page.svelte";

// A page's styles put each popup above its modal backdrop.
beforeEach(() => {
	liftPopups();
});

describe("AlertDialog axe", () => {
	it("has no violations closed", async () => {
		await render(AlertDialogPage);
		await expect.element(page.getByRole("button", { name: "Delete file" })).toBeVisible();
		await expectNoAxeViolations();
	});

	it("has no violations open", async () => {
		await render(AlertDialogPage);
		await userEvent.click(page.getByRole("button", { name: "Delete file" }));
		await expect.element(page.getByRole("alertdialog", { name: "Delete the file?" })).toBeVisible();
		await expectNoAxeViolations();
	});
});

describe("AlertDialog accessibility tree", () => {
	it("shows the closed trigger", async () => {
		await render(AlertDialogPage);
		await expect.element(page.getByRole("button").first()).toBeVisible();
		await expect.element(page.elementLocator(document.body)).toMatchAriaInlineSnapshot(`
			- main:
			  - heading "Files" [level=1]
			  - button "Delete file"
		`);
	});

	it("shows only the alert dialog while it is open", async () => {
		await render(AlertDialogPage);
		await userEvent.click(page.getByRole("button").first());
		await expect.element(page.getByRole("alertdialog")).toBeVisible();
		await expect.element(page.elementLocator(document.body)).toMatchAriaInlineSnapshot(`
			- alertdialog "Delete the file?":
			  - heading "Delete the file?" [level=2]
			  - paragraph: This can't be undone.
			  - button "Cancel"
			  - button "Delete"
		`);
	});
});
