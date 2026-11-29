// The accessibility tree of RadioGroup on a page, in each state a user meets it in, and the axe
// checks for each state: nothing checked, checked, disabled, read-only, required and invalid.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";

import { expectNoAxeViolations } from "../../kit/kit-axe.js";
import RadioGroupPage from "./fixtures/radio-group-page.svelte";

describe("RadioGroup accessibility tree", () => {
	it("shows the group named by its heading, with its radios named by their labels", async () => {
		const screen = await render(RadioGroupPage);
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- text: Size
			- radiogroup "Size":
			  - radio "small"
			  - text: small
			  - radio "medium"
			  - text: medium
			  - radio "large" [disabled]
			  - text: large
			- text: Pick a size.
		`);
	});

	it("shows the checked radio", async () => {
		const screen = await render(RadioGroupPage, { value: "medium" });
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- text: Size
			- radiogroup "Size":
			  - radio "small"
			  - text: small
			  - radio "medium" [checked]
			  - text: medium
			  - radio "large" [disabled]
			  - text: large
			- text: Pick a size.
		`);
	});

	it("shows a disabled group's radios disabled", async () => {
		const screen = await render(RadioGroupPage, { disabled: true, value: "small" });
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- text: Size
			- radiogroup "Size" [disabled]:
			  - radio "small" [checked] [disabled]
			  - text: small
			  - radio "medium" [disabled]
			  - text: medium
			  - radio "large" [disabled]
			  - text: large
			- text: Pick a size.
		`);
	});
});

describe("RadioGroup axe", () => {
	it.each([
		["with nothing checked", {}],
		["with a radio checked", { value: "medium" }],
		["disabled", { disabled: true, value: "small" }],
		["read-only", { readOnly: true, value: "small" }],
		["required", { required: true }],
		["invalid", { invalid: true }],
	])("has no violations %s", async (_name, props) => {
		const screen = await render(RadioGroupPage, props);
		await expect.element(screen.getByRole("radiogroup", { name: "Size" })).toBeInTheDocument();
		await expectNoAxeViolations();
	});
});
