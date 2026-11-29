// Toggle for assistive technology: the accessibility tree in each state, and the axe checks.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";

import { expectNoAxeViolations } from "../../kit/kit-axe.js";
import TogglePage from "./fixtures/toggle-page.svelte";

describe("Toggle axe", () => {
	it.each([
		["off", {}],
		["on", { pressed: true }],
		["disabled", { disabled: true }],
	])("has no violations %s", async (_name, props) => {
		const screen = await render(TogglePage, props);
		await expect.element(screen.getByRole("button", { name: "Bold" }).first()).toBeInTheDocument();
		await expectNoAxeViolations();
	});
});

describe("Toggle accessibility tree", () => {
	it("shows the page off", async () => {
		const screen = await render(TogglePage, {});
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- button "Bold"
			- button "Italic"
		`);
	});

	it("shows the page on", async () => {
		const screen = await render(TogglePage, { pressed: true });
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- button "Bold" [pressed]
			- button "Italic" [pressed]
		`);
	});

	it("shows the page disabled", async () => {
		const screen = await render(TogglePage, { disabled: true });
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- button "Bold" [disabled]
			- button "Italic" [disabled]
		`);
	});
});
