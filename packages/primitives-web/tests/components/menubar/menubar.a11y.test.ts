// Menubar on a page, in each state a user meets it in: no axe violations closed (horizontal and
// vertical), with a menu open (modal and not), after arrow keys move focus, and with a submenu open.

import { beforeEach, describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { expectNoAxeViolations } from "../../kit/kit-axe.js";
import MenubarDemo from "./fixtures/menubar-demo.svelte";
import MenubarMenus from "./fixtures/menubar-menus.svelte";
import MenubarPage from "./fixtures/menubar-page.svelte";

const file = () => page.getByRole("menuitem", { name: "File" });

describe("Menubar axe", () => {
	it.each([
		["closed", {}],
		["vertical", { orientation: "vertical" as const }],
	])("has no violations %s", async (_name, props) => {
		await render(MenubarPage, props);
		await expect.element(page.getByRole("menubar", { name: "Application" })).toBeVisible();
		await expectNoAxeViolations();
	});

	it.each([
		["modal", {}],
		["non-modal", { modal: false }],
	])("has no violations with a menu open (%s)", async (_name, props) => {
		await render(MenubarPage, props);
		await userEvent.click(file());
		await expect.element(page.getByRole("menuitem", { name: "New" })).toBeVisible();
		await expectNoAxeViolations();
	});

	it("has no violations after the arrow keys move between triggers", async () => {
		await render(MenubarPage);
		file().element().focus();
		await userEvent.keyboard("{ArrowRight}");
		await expect.element(page.getByRole("menuitem", { name: "Edit" })).toHaveFocus();
		await expectNoAxeViolations();
	});

	it("has no violations with a submenu open", async () => {
		await render(MenubarPage);
		await userEvent.click(file());
		await userEvent.click(page.getByRole("menuitem", { name: "Export" }));
		await expect.element(page.getByRole("menuitem", { name: "PDF" })).toBeVisible();
		await expectNoAxeViolations();
	});
});

describe("Menubar", () => {
	beforeEach(async () => {
		await userEvent.unhover(document.body);
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe.each([
		{ name: "contained triggers", variant: "contained" },
		{ name: "detached triggers", variant: "detached" },
		{ name: "multiple contained triggers", variant: "multiple" },
	] as const)("when using $name", ({ variant }) => {
		const renderMenubar = (props: Record<string, unknown> = {}) =>
			render(MenubarDemo, { variant, ...props });

		describe("role", () => {
			it('sets role="menubar" on the root element', async () => {
				await renderMenubar();
				expect(page.getByRole("menubar").query()).not.toBe(null);
			});

			it('sets role="menuitem" on menu triggers', async () => {
				await renderMenubar();
				expect(page.getByRole("menuitem").elements()).toHaveLength(3);
			});
		});
	});

	describe("role", () => {
		it("sets aria-orientation on the root element", async () => {
			await render(MenubarMenus, {
				menubar: { orientation: "vertical" },
				menus: [],
			});
			expect(page.getByRole("menubar").element()).toHaveAttribute("aria-orientation", "vertical");
		});
	});
});
