// ToggleGroup for assistive technology: the accessibility tree in each state, and the axe checks.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";

import { expectNoAxeViolations } from "../../kit/kit-axe.js";
import ToggleGroupPage from "./fixtures/toggle-group-page.svelte";

describe("ToggleGroup axe", () => {
	it.each([
		["with nothing pressed", {}],
		["with one pressed", { value: ["center"] }],
		["with several pressed", { multiple: true, value: ["left", "center"] }],
		["disabled", { disabled: true }],
	])("has no violations %s", async (_name, props) => {
		const screen = await render(ToggleGroupPage, props);
		await expect
			.element(screen.getByRole("group", { name: "Alignment" }).first())
			.toBeInTheDocument();
		await expectNoAxeViolations();
	});
});

describe("ToggleGroup accessibility tree", () => {
	it("shows the page with nothing pressed", async () => {
		const screen = await render(ToggleGroupPage, {});
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- group "Alignment":
			  - button "Left"
			  - button "Center"
			  - button "Right" [disabled]
		`);
	});

	it("shows the page with one pressed", async () => {
		const screen = await render(ToggleGroupPage, { value: ["center"] });
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- group "Alignment":
			  - button "Left"
			  - button "Center" [pressed]
			  - button "Right" [disabled]
		`);
	});

	it("shows the page with several pressed", async () => {
		const screen = await render(ToggleGroupPage, { multiple: true, value: ["left", "center"] });
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- group "Alignment":
			  - button "Left" [pressed]
			  - button "Center" [pressed]
			  - button "Right" [disabled]
		`);
	});

	it("shows the page disabled", async () => {
		const screen = await render(ToggleGroupPage, { disabled: true });
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- group "Alignment":
			  - button "Left" [disabled]
			  - button "Center" [disabled]
			  - button "Right" [disabled]
		`);
	});
});
