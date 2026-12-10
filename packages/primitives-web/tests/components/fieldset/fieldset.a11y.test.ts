// The accessibility tree of Fieldset on a page, enabled and disabled, and the axe checks for each
// state.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";

import { expectNoAxeViolations } from "../../kit/kit-axe.js";
import FieldsetPage from "./fixtures/fieldset-page.svelte";

describe("Fieldset accessibility tree", () => {
	it("shows each fieldset as a group named by its legend", async () => {
		const screen = await render(FieldsetPage);
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- group "Billing":
			  - text: Billing Name
			  - textbox "Name"
			  - group "Shipping":
			    - text: Shipping Street
			    - textbox "Street"
		`);
	});

	it("shows the disabled state on every field", async () => {
		const screen = await render(FieldsetPage, { disabled: true });
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- group "Billing":
			  - text: Billing Name
			  - textbox "Name" [disabled]
			  - group "Shipping":
			    - text: Shipping Street
			    - textbox "Street" [disabled]
		`);
	});
});

describe("Fieldset axe", () => {
	it.each([
		["enabled", {}],
		["disabled", { disabled: true }],
	])("has no violations %s", async (_name, props) => {
		const screen = await render(FieldsetPage, props);
		await expect.element(screen.getByRole("group", { name: "Billing" })).toBeInTheDocument();
		await expectNoAxeViolations();
	});
});
