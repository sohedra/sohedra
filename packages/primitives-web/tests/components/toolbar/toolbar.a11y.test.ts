// Toolbar for assistive technology: the accessibility tree in each state, and the axe checks.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";

import { expectNoAxeViolations } from "../../kit/kit-axe.js";
import ToolbarPage from "./fixtures/toolbar-page.svelte";

describe("Toolbar axe", () => {
	it.each([
		["horizontal", {}],
		["vertical", { orientation: "vertical" as const }],
		["disabled", { disabled: true }],
	])("has no violations %s", async (_name, props) => {
		const screen = await render(ToolbarPage, props);
		await expect
			.element(screen.getByRole("toolbar", { name: "Formatting" }).first())
			.toBeInTheDocument();
		await expectNoAxeViolations();
	});
});

describe("Toolbar accessibility tree", () => {
	it("shows the page horizontal", async () => {
		const screen = await render(ToolbarPage, {});
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- toolbar "Formatting":
			  - group "History":
			    - button "Undo"
			    - button "Redo" [disabled]
			  - separator
			  - group "Style":
			    - button "Bold" [pressed]
			  - separator
			  - link "Help":
			    - /url: "#help"
			  - textbox "Font size": "12"
		`);
	});

	it("shows the page vertical", async () => {
		const screen = await render(ToolbarPage, { orientation: "vertical" as const });
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- toolbar "Formatting":
			  - group "History":
			    - button "Undo"
			    - button "Redo" [disabled]
			  - separator
			  - group "Style":
			    - button "Bold" [pressed]
			  - separator
			  - link "Help":
			    - /url: "#help"
			  - textbox "Font size": "12"
		`);
	});

	it("shows the page disabled", async () => {
		const screen = await render(ToolbarPage, { disabled: true });
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- toolbar "Formatting":
			  - group "History":
			    - button "Undo" [disabled]
			    - button "Redo" [disabled]
			  - separator
			  - group "Style":
			    - button "Bold" [disabled] [pressed]
			  - separator
			  - link "Help":
			    - /url: "#help"
			  - textbox "Font size" [disabled]: "12"
		`);
	});
});
