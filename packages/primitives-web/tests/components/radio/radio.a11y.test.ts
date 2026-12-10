// The accessibility tree of Radio in a group on a page, in each state a user meets it in, and the
// axe check for checked, unchecked and disabled radios in an invalid Field (the group's own states
// are in radio-group.a11y.test.ts).
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";

import { expectNoAxeViolations } from "../../kit/kit-axe.js";
import RadioGroupPage from "../radio-group/fixtures/radio-group-page.svelte";
import RadioPage from "./fixtures/radio-page.svelte";

describe("Radio accessibility tree", () => {
	it("shows unchecked radios, each named by its label, and the disabled one", async () => {
		const screen = await render(RadioPage);
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- text: Size
			- radiogroup "Size":
			  - radio "small"
			  - text: small
			  - radio "medium"
			  - text: medium large
			  - radio "large" [disabled]
		`);
	});

	it("shows the checked radio", async () => {
		const screen = await render(RadioPage, { value: "medium" });
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- text: Size
			- radiogroup "Size":
			  - radio "small"
			  - text: small
			  - radio "medium" [checked]
			  - text: medium large
			  - radio "large" [disabled]
		`);
	});

	it("shows read-only and required radios as the unchecked ones", async () => {
		const screen = await render(RadioPage, { readOnly: true, required: true });
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- text: Size
			- radiogroup "Size":
			  - radio "small"
			  - text: small
			  - radio "medium"
			  - text: medium large
			  - radio "large" [disabled]
		`);
	});
});

describe("Radio axe", () => {
	it("has no violations checked, unchecked and disabled", async () => {
		const screen = await render(RadioGroupPage, { value: "small" });
		await expect.element(screen.getByRole("radio", { name: "small" })).toBeChecked();
		await expectNoAxeViolations();
	});
});
