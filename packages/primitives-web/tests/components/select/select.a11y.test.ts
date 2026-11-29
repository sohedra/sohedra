// Select with every part on a page, in each state a user meets it in: no axe violations, and the
// accessibility tree, closed, open, with several values, in a Field and aligned over its trigger.

import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { expectNoAxeViolations } from "../../kit/kit-axe.js";
import SelectPage from "./fixtures/select-page.svelte";

const trigger = () => page.getByRole("combobox", { name: "Produce" });
const body = () => page.elementLocator(document.body);

async function open() {
	await userEvent.click(trigger());
	await expect.element(page.getByRole("listbox")).toBeVisible();
}

describe("Select axe", () => {
	it("has no violations closed", async () => {
		await render(SelectPage);
		await expect.element(trigger()).toBeVisible();
		await expectNoAxeViolations();
	});

	it("has no violations open", async () => {
		await render(SelectPage);
		await open();
		await expectNoAxeViolations();
	});

	it("has no violations open with multiple selection", async () => {
		await render(SelectPage, { multiple: true });
		await open();
		await expect
			.element(page.getByRole("option", { name: "Leek" }))
			.toHaveAttribute("aria-selected", "true");
		await expectNoAxeViolations();
	});

	it("has no violations inside a Field with a label, closed and open", async () => {
		await render(SelectPage, { field: true });
		await expect.element(trigger()).toBeVisible();
		await expectNoAxeViolations();
		await open();
		await expectNoAxeViolations();
	});

	it("has no violations with the popup aligned over the trigger", async () => {
		await render(SelectPage, { aligned: true });
		await open();
		// Item-aligned: the popup sits over the trigger, on no side of it.
		await expect
			.poll(() => document.querySelector('[role="listbox"]')?.closest('[data-side="none"]'))
			.not.toBe(null);
		await expectNoAxeViolations();
	});
});

describe("Select accessibility tree", () => {
	it("shows the closed trigger, named by its label, with its value", async () => {
		await render(SelectPage);
		await expect.element(trigger()).toBeVisible();
		await expect.element(body()).toMatchAriaInlineSnapshot(`
			- main:
			  - heading "Order" [level=1]
			  - text: Produce
			  - combobox "Produce": banana
		`);
	});

	it("shows the open listbox, its groups, and the selected option", async () => {
		await render(SelectPage);
		await open();
		await expect.element(body()).toMatchAriaInlineSnapshot(`
			- main:
			  - heading "Order" [level=1]
			  - text: Produce
			  - combobox "Produce" [expanded]: banana
			  - listbox:
			    - group "Fruits":
			      - option "Apple"
			      - option "Banana" [selected]
			      - option "Cherry"
			    - group "Vegetables":
			      - option "Carrot"
			      - option "Leek"
			      - option "Kale" [disabled]
		`);
	});

	it("shows every selected option of a multiple select", async () => {
		await render(SelectPage, { multiple: true });
		await open();
		await expect.element(body()).toMatchAriaInlineSnapshot(`
			- main:
			  - heading "Order" [level=1]
			  - text: Produce
			  - combobox "Produce" [expanded]: apple, leek
			  - listbox:
			    - group "Fruits":
			      - option "Apple" [selected]
			      - option "Banana"
			      - option "Cherry"
			    - group "Vegetables":
			      - option "Carrot"
			      - option "Leek" [selected]
			      - option "Kale" [disabled]
		`);
	});

	it("shows the trigger named by a Field's label, and the Field's description", async () => {
		await render(SelectPage, { field: true });
		await expect.element(trigger()).toBeVisible();
		await expect.element(body()).toMatchAriaInlineSnapshot(`
			- main:
			  - heading "Order" [level=1]
			  - text: Produce
			  - combobox "Produce": banana
			  - paragraph: Pick what goes in the basket.
		`);
	});

	it("shows the open listbox of a select in a Field", async () => {
		await render(SelectPage, { field: true });
		await open();
		await expect.element(body()).toMatchAriaInlineSnapshot(`
			- main:
			  - heading "Order" [level=1]
			  - text: Produce
			  - combobox "Produce" [expanded]: banana
			  - listbox:
			    - group "Fruits":
			      - option "Apple"
			      - option "Banana" [selected]
			      - option "Cherry"
			    - group "Vegetables":
			      - option "Carrot"
			      - option "Leek"
			      - option "Kale" [disabled]
			  - paragraph: Pick what goes in the basket.
		`);
	});

	it("shows the listbox aligned over the trigger", async () => {
		await render(SelectPage, { aligned: true });
		await open();
		await expect.element(body()).toMatchAriaInlineSnapshot(`
			- main:
			  - heading "Order" [level=1]
			  - text: Produce
			  - combobox "Produce" [expanded]: banana
			  - listbox:
			    - group "Fruits":
			      - option "Apple"
			      - option "Banana" [selected]
			      - option "Cherry"
			    - group "Vegetables":
			      - option "Carrot"
			      - option "Leek"
			      - option "Kale" [disabled]
		`);
	});
});
