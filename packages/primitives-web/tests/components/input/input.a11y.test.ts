// The accessibility tree of Input on a page, in each state a user meets it in, and the axe checks
// for each state: labelled, disabled, and in an invalid field.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";

import { expectNoAxeViolations } from "../../kit/kit-axe.js";
import InputPage from "./fixtures/input-page.svelte";

describe("Input accessibility tree", () => {
	it("shows each input named by its label or aria-label", async () => {
		const screen = await render(InputPage);
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- text: City
			- textbox "City": Ankara
			- textbox "Search"
		`);
	});

	it("shows the disabled state", async () => {
		const screen = await render(InputPage, { disabled: true });
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- text: City
			- textbox "City" [disabled]: Ankara
			- textbox "Search" [disabled]
		`);
	});

	it("shows the invalid state and its error", async () => {
		const screen = await render(InputPage, { invalid: true });
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- text: City
			- textbox "City": Ankara
			- text: Required.
			- textbox "Search"
		`);
	});
});

describe("Input axe", () => {
	it.each([
		["enabled", {}],
		["disabled", { disabled: true }],
		["invalid", { invalid: true }],
	])("has no violations %s", async (_name, props) => {
		const screen = await render(InputPage, props);
		await expect.element(screen.getByRole("textbox", { name: "City" })).toBeInTheDocument();
		await expectNoAxeViolations();
	});
});
