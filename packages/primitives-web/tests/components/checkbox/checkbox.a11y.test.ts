// The accessibility tree of Checkbox on a page, in each state a user meets it in, and the axe
// checks for each state: beside labels, in an invalid Field and as a native button.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";

import { expectNoAxeViolations } from "../../kit/kit-axe.js";
import CheckboxPage from "./fixtures/checkbox-page.svelte";

describe("Checkbox accessibility tree", () => {
	it("shows unchecked checkboxes, each named by its label", async () => {
		const screen = await render(CheckboxPage);
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- checkbox "Accept the terms"
			- text: Accept the terms
			- checkbox "Subscribe"
			- text: Subscribe
			- paragraph: Weekly, no spam.
			- text: Pick this to continue.
			- checkbox "Remember me"
			- text: Remember me Send a copy
			- checkbox "Send a copy"
		`);
	});

	it("shows the checked state", async () => {
		const screen = await render(CheckboxPage, { checked: true });
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- checkbox "Accept the terms" [checked]
			- text: Accept the terms
			- checkbox "Subscribe" [checked]
			- text: Subscribe
			- paragraph: Weekly, no spam.
			- text: Pick this to continue.
			- checkbox "Remember me" [checked]
			- text: Remember me Send a copy
			- checkbox "Send a copy" [checked]
		`);
	});

	it("shows the mixed state", async () => {
		const screen = await render(CheckboxPage, { indeterminate: true });
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- checkbox "Accept the terms" [checked=mixed]
			- text: Accept the terms
			- checkbox "Subscribe"
			- text: Subscribe
			- paragraph: Weekly, no spam.
			- text: Pick this to continue.
			- checkbox "Remember me"
			- text: Remember me Send a copy
			- checkbox "Send a copy"
		`);
	});

	it("shows the disabled state", async () => {
		const screen = await render(CheckboxPage, { disabled: true });
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- checkbox "Accept the terms" [disabled]
			- text: Accept the terms
			- checkbox "Subscribe" [disabled]
			- text: Subscribe
			- paragraph: Weekly, no spam.
			- text: Pick this to continue.
			- checkbox "Remember me" [disabled]
			- text: Remember me Send a copy
			- checkbox "Send a copy" [disabled]
		`);
	});

	it("shows read-only and required checkboxes as the unchecked ones", async () => {
		const screen = await render(CheckboxPage, { readOnly: true, required: true });
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- checkbox "Accept the terms"
			- text: Accept the terms
			- checkbox "Subscribe"
			- text: Subscribe
			- paragraph: Weekly, no spam.
			- text: Pick this to continue.
			- checkbox "Remember me"
			- text: Remember me Send a copy
			- checkbox "Send a copy"
		`);
	});
});

describe("Checkbox axe", () => {
	it.each([
		["unchecked", {}],
		["checked", { checked: true }],
		["indeterminate", { indeterminate: true }],
		["disabled", { disabled: true }],
		["read-only", { readOnly: true }],
		["required", { required: true }],
	])("has no violations %s", async (_name, props) => {
		const screen = await render(CheckboxPage, props);
		await expect
			.element(screen.getByRole("checkbox", { name: "Accept the terms" }))
			.toBeInTheDocument();
		await expect.element(screen.getByRole("checkbox", { name: "Remember me" })).toBeInTheDocument();
		await expect.element(screen.getByRole("checkbox", { name: "Send a copy" })).toBeInTheDocument();
		await expectNoAxeViolations();
	});
});
