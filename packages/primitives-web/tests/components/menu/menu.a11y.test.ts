// Menu with every part on a page, in each state a user meets it in: no axe violations closed, open
// (modal and not), with an item highlighted by the keyboard, with a submenu open, and filterable.

import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { expectNoAxeViolations } from "../../kit/kit-axe.js";
import MenuPage from "./fixtures/menu-page.svelte";

const trigger = () => page.getByRole("button", { name: "File" });

describe("Menu axe", () => {
	it("has no violations closed", async () => {
		await render(MenuPage);
		await expect.element(trigger()).toBeVisible();
		await expectNoAxeViolations();
	});

	it.each([
		["modal", {}],
		["non-modal", { modal: false }],
	])("has no violations open (%s)", async (_name, props) => {
		await render(MenuPage, props);
		await userEvent.click(trigger());
		await expect.element(page.getByRole("menu", { name: "File" })).toBeVisible();
		await expectNoAxeViolations();
	});

	it("has no violations with an item highlighted by the keyboard", async () => {
		await render(MenuPage);
		trigger().element().focus();
		await userEvent.keyboard("{ArrowDown}");
		await expect.element(page.getByRole("menuitem", { name: "New file" })).toHaveFocus();
		await userEvent.keyboard("{ArrowDown}");
		await expectNoAxeViolations();
	});

	it("has no violations with a submenu open", async () => {
		await render(MenuPage);
		await userEvent.click(trigger());
		await userEvent.click(page.getByRole("menuitem", { name: "Share" }));
		await expect.element(page.getByRole("menuitem", { name: "Email" })).toBeVisible();
		await expectNoAxeViolations();
	});

	it("has no violations as a filterable menu, open and filtered", async () => {
		await render(MenuPage, { filterable: true });
		await userEvent.click(page.getByRole("button", { name: "Actions" }));
		const input = page.getByRole("searchbox", { name: "Filter actions" });
		await expect.element(input).toBeVisible();
		await expectNoAxeViolations();

		await userEvent.type(input, "co");
		await expect.element(page.getByRole("menuitem", { name: "Paste" })).not.toBeInTheDocument();
		await expectNoAxeViolations();

		await userEvent.type(input, "zz");
		await expect.element(page.getByText("No actions")).toBeVisible();
		await expectNoAxeViolations();
	});
});
