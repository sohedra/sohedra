// The accessibility tree of a CheckboxGroup with a parent checkbox on a page, in each state a user
// meets it in, and the axe checks for each: none, some and all checked, and disabled.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";

import { expectNoAxeViolations } from "../../kit/kit-axe.js";
import CheckboxGroupPage from "./fixtures/checkbox-group-page.svelte";

describe("CheckboxGroup accessibility tree", () => {
	it("shows the group named by its heading, with nothing checked", async () => {
		const screen = await render(CheckboxGroupPage);
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- text: Fruits
			- group "Fruits":
			  - checkbox "All fruits"
			  - text: All fruits
			  - checkbox "apple"
			  - text: apple
			  - checkbox "banana"
			  - text: banana
			  - checkbox "cherry"
			  - text: cherry
		`);
	});

	it("shows the parent checkbox mixed while some are checked", async () => {
		const screen = await render(CheckboxGroupPage, { value: ["apple"] });
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- text: Fruits
			- group "Fruits":
			  - checkbox "All fruits" [checked=mixed]
			  - text: All fruits
			  - checkbox "apple" [checked]
			  - text: apple
			  - checkbox "banana"
			  - text: banana
			  - checkbox "cherry"
			  - text: cherry
		`);
	});

	it("shows the parent checkbox checked while all are checked", async () => {
		const screen = await render(CheckboxGroupPage, { value: ["apple", "banana", "cherry"] });
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- text: Fruits
			- group "Fruits":
			  - checkbox "All fruits" [checked]
			  - text: All fruits
			  - checkbox "apple" [checked]
			  - text: apple
			  - checkbox "banana" [checked]
			  - text: banana
			  - checkbox "cherry" [checked]
			  - text: cherry
		`);
	});

	it("shows a disabled group's checkboxes disabled", async () => {
		const screen = await render(CheckboxGroupPage, { disabled: true });
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- text: Fruits
			- group "Fruits":
			  - checkbox "All fruits" [disabled]
			  - text: All fruits
			  - checkbox "apple" [disabled]
			  - text: apple
			  - checkbox "banana" [disabled]
			  - text: banana
			  - checkbox "cherry" [disabled]
			  - text: cherry
		`);
	});
});

describe("CheckboxGroup axe", () => {
	it.each([
		["with nothing checked", {}],
		["with some checked (parent mixed)", { value: ["apple"] }],
		["with all checked", { value: ["apple", "banana", "cherry"] }],
		["disabled", { disabled: true }],
	])("has no violations %s", async (_name, props) => {
		const screen = await render(CheckboxGroupPage, props);
		await expect.element(screen.getByRole("checkbox", { name: "All fruits" })).toBeInTheDocument();
		await expectNoAxeViolations();
	});
});
