// Collapsible's accessibility: axe in each state, and after the trigger opens the panel.

import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { expectNoAxeViolations } from "../../kit/kit-axe.js";
import CollapsiblePage from "./fixtures/collapsible-page.svelte";

describe("Collapsible accessibility", () => {
	it.each([
		["closed", {}],
		["open", { open: true }],
		["closed with the panel kept mounted", { keepMounted: true }],
		["disabled", { disabled: true }],
	])("has no violations %s", async (_name, props) => {
		await render(CollapsiblePage, props);
		await expect
			.element(page.getByRole("button", { name: "Details" }).element())
			.toBeInTheDocument();
		await expectNoAxeViolations();
	});

	it("has no violations after the trigger opens the panel", async () => {
		await render(CollapsiblePage);
		await userEvent.click(page.getByRole("button", { name: "Details" }).element());
		await expect.element(page.getByText("The details.", { exact: true }).element()).toBeVisible();
		await expectNoAxeViolations();
	});
});
