// NavigationMenu with every part on a page, in each state a user meets it in: closed, an item open,
// a nested menu open, and a vertical menu with an item open.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { expectNoAxeViolations } from "../../kit/kit-axe.js";
import { focusVisibly } from "../../kit/kit-keyboard.js";
import NavigationMenuPage from "./fixtures/navigation-menu-page.svelte";

describe("NavigationMenu axe", () => {
	it("has no violations closed", async () => {
		await render(NavigationMenuPage);
		await expect.element(page.getByRole("navigation", { name: "Main" })).toBeVisible();
		await expectNoAxeViolations();
	});

	it("has no violations with an item open", async () => {
		await render(NavigationMenuPage);
		await userEvent.click(page.getByRole("button", { name: "Handbook" }));
		await expect.element(page.getByRole("link", { name: "Composition" })).toBeVisible();
		await expectNoAxeViolations();
	});

	it("has no violations with a nested menu open", async () => {
		await render(NavigationMenuPage, { defaultValue: "overview", nestedDefaultValue: "guides" });
		await expect.element(page.getByRole("link", { name: "Styling" })).toBeVisible();
		await expectNoAxeViolations();
	});

	it("has no violations vertical, with an item open", async () => {
		await render(NavigationMenuPage, { orientation: "vertical" });
		focusVisibly(page.getByRole("button", { name: "Overview" }).element());
		await userEvent.keyboard("{ArrowRight}");
		await expect.element(page.getByRole("link", { name: "Quick start" })).toBeVisible();
		await expectNoAxeViolations();
	});
});
