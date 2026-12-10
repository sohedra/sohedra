// Tabs for assistive technology: the axe checks with each tab selected, hidden panels kept
// mounted, vertical, and after the arrow keys; the accessibility tree in each state.

import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import { expectNoAxeViolations } from "../../kit/kit-axe.js";
import TabsPage from "./fixtures/tabs-page.svelte";

describe("Tabs axe", () => {
	it.each([
		["with the first tab selected", {}],
		["with another tab selected", { value: "activity" }],
		["with hidden panels kept mounted", { keepMounted: true }],
		["vertical", { orientation: "vertical" as const }],
	])("has no violations %s", async (_name, props) => {
		const screen = await render(TabsPage, props);
		await expect.element(screen.getByRole("tablist", { name: "Project" })).toBeInTheDocument();
		await expectNoAxeViolations();
	});

	it("has no violations after the arrow keys move the selection", async () => {
		const screen = await render(TabsPage);
		await userEvent.click(screen.getByRole("tab", { name: "Overview" }));
		await userEvent.keyboard("{ArrowRight}");
		await expect.element(screen.getByRole("tab", { name: "Activity" })).toHaveFocus();
		await expectNoAxeViolations();
	});
});

describe("Tabs accessibility tree", () => {
	it("shows the page with the first tab selected", async () => {
		const screen = await render(TabsPage, {});
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- tablist "Project":
			  - tab "Overview" [selected]
			  - tab "Activity"
			  - tab "Settings" [disabled]
			- tabpanel "Overview": Overview content
		`);
	});

	it("shows the page with another tab selected", async () => {
		const screen = await render(TabsPage, { value: "activity" });
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- tablist "Project":
			  - tab "Overview"
			  - tab "Activity" [selected]
			  - tab "Settings" [disabled]
			- tabpanel "Activity": Activity content
		`);
	});

	it("shows the page vertical", async () => {
		const screen = await render(TabsPage, { orientation: "vertical" as const });
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- tablist "Project":
			  - tab "Overview" [selected]
			  - tab "Activity"
			  - tab "Settings" [disabled]
			- tabpanel "Overview": Overview content
		`);
	});
});
