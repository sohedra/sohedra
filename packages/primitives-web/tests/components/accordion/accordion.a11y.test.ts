// Accordion's accessibility: axe with items closed, open, kept mounted, and after a trigger opens.

import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { expectNoAxeViolations } from "../../kit/kit-axe.js";
import AccordionPage from "./fixtures/accordion-page.svelte";

describe("Accordion accessibility", () => {
	it("has no violations with every item closed", async () => {
		await render(AccordionPage);
		await expect.element(page.getByRole("button", { name: "Section one" }).element()).toBeVisible();
		await expectNoAxeViolations();
	});

	it("has no violations with items open", async () => {
		await render(AccordionPage, { value: ["one", "two"] });
		await expect
			.element(page.getByText("Content of section two", { exact: true }).element())
			.toBeVisible();
		await expectNoAxeViolations();
	});

	it("has no violations with closed panels kept mounted", async () => {
		await render(AccordionPage, { keepMounted: true });
		await expect.element(page.getByRole("button", { name: "Section one" }).element()).toBeVisible();
		await expectNoAxeViolations();
	});

	it("has no violations after a trigger opens its panel", async () => {
		await render(AccordionPage);
		await userEvent.click(page.getByRole("button", { name: "Section one" }).element());
		await expect
			.element(page.getByText("Content of section one", { exact: true }).element())
			.toBeVisible();
		await expectNoAxeViolations();
	});
});
