// Drawer with every part on a page, closed, open and with a nested drawer: no axe violations, and
// the accessibility tree.

import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { expectNoAxeViolations } from "../../kit/kit-axe.js";
import DrawerPage from "./fixtures/drawer-page.svelte";

describe("Drawer axe", () => {
	it("has no violations closed", async () => {
		await render(DrawerPage);
		await expect.element(page.getByRole("button", { name: "Filters" })).toBeVisible();
		await expectNoAxeViolations();
	});

	it.each([
		["modal", {}],
		["non-modal", { modal: false }],
	])("has no violations open (%s)", async (_name, props) => {
		await render(DrawerPage, props);
		await userEvent.click(page.getByRole("button", { name: "Filters" }));
		await expect.element(page.getByRole("dialog", { name: "Filters" })).toBeVisible();
		await expectNoAxeViolations();
	});

	it("has no violations with a nested drawer open", async () => {
		await render(DrawerPage, { nested: true });
		await userEvent.click(page.getByRole("button", { name: "Filters" }));
		// The unstyled popup sits under the modal's internal backdrop, so a real pointer can't reach it.
		(page.getByRole("button", { name: "More filters" }).element() as HTMLElement).click();
		await expect.element(page.getByRole("dialog", { name: "More filters" })).toBeVisible();
		await expectNoAxeViolations();
	});
});

describe("Drawer accessibility tree", () => {
	it("shows the closed trigger", async () => {
		await render(DrawerPage);
		await expect.element(page.getByRole("button", { name: "Filters" })).toBeVisible();
		await expect.element(page.elementLocator(document.body)).toMatchAriaInlineSnapshot(`
			- main:
			  - heading "Orders" [level=1]
			  - button "Filters"
		`);
	});

	it("shows only the drawer while a modal one is open", async () => {
		await render(DrawerPage);
		await userEvent.click(page.getByRole("button", { name: "Filters" }));
		await expect.element(page.getByRole("dialog", { name: "Filters" })).toBeVisible();
		await expect.element(page.elementLocator(document.body)).toMatchAriaInlineSnapshot(`
			- dialog "Filters":
			  - heading "Filters" [level=2]
			  - paragraph: Narrow the order list.
			  - text: Customer
			  - textbox "Customer"
			  - button "Close"
		`);
	});
});
