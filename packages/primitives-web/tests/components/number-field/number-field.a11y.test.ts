// The accessibility tree of NumberField on a page, in each state a user meets it in, and the axe
// checks for each state: with a value, empty, at the minimum and maximum, disabled, read-only and
// invalid.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";

import { expectNoAxeViolations } from "../../kit/kit-axe.js";
import NumberFieldPage from "./fixtures/number-field-page.svelte";

describe("NumberField accessibility tree", () => {
	it("shows the input named by its label, between the steppers", async () => {
		const screen = await render(NumberFieldPage);
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- text: Quantity
			- group:
			  - button "Decrease"
			  - textbox "Quantity": "5"
			  - button "Increase"
			- text: Out of stock.
		`);
	});

	it("shows unavailable steppers at the bounds", async () => {
		const screen = await render(NumberFieldPage, { value: 10 });
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- text: Quantity
			- group:
			  - button "Decrease"
			  - textbox "Quantity": "10"
			  - button "Increase" [disabled]
			- text: Out of stock.
		`);
	});

	it("shows the disabled state", async () => {
		const screen = await render(NumberFieldPage, { disabled: true });
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- text: Quantity
			- group:
			  - button "Decrease" [disabled]
			  - textbox "Quantity" [disabled]: "5"
			  - button "Increase" [disabled]
			- text: Out of stock.
		`);
	});

	it("shows the invalid state and its error", async () => {
		const screen = await render(NumberFieldPage, { invalid: true });
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- text: Quantity
			- group:
			  - button "Decrease"
			  - textbox "Quantity": "5"
			  - button "Increase"
			- text: Out of stock.
		`);
	});
});

describe("NumberField axe", () => {
	it.each([
		["with a value", {}],
		["empty", { empty: true }],
		["at the minimum", { value: 0 }],
		["at the maximum", { value: 10 }],
		["disabled", { disabled: true }],
		["read-only", { readOnly: true }],
		["invalid", { invalid: true }],
	])("has no violations %s", async (_name, props) => {
		const screen = await render(NumberFieldPage, props);
		await expect.element(screen.getByRole("textbox", { name: "Quantity" })).toBeInTheDocument();
		await expectNoAxeViolations();
	});
});
