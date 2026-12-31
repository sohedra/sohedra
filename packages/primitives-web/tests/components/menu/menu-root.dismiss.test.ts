// Menu.Root dismissal: Escape in a submenu leaves the parent menu open by default, also with focus
// outside the menus, and closes it with closeParentOnEsc.

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { settle } from "../../kit/kit-frames.js";
import MenuRootBTestMenu from "./fixtures/menu-root-b-test-menu.svelte";

describe("Menu.Root", () => {
	beforeEach(async () => {
		await userEvent.unhover(document.body);
	});

	describe.each([
		{ name: "contained triggers", variant: "contained" as const },
		{ name: "detached triggers", variant: "detached" as const },
	])("when using $name", ({ variant }) => {
		describe("prop: closeParentOnEsc", () => {
			it("does not close the parent menu when the Escape key is pressed by default", async () => {
				await render(MenuRootBTestMenu, { variant });

				const trigger = page.getByRole("button", { name: "Toggle" }).element();
				trigger.focus();
				await settle();

				await userEvent.keyboard("[ArrowDown]");
				await vi.waitFor(() => {
					expect(page.getByTestId("item-1").element()).toHaveFocus();
				});

				await userEvent.keyboard("[ArrowDown]");
				await vi.waitFor(() => {
					expect(page.getByTestId("item-2").element()).toHaveFocus();
				});

				await userEvent.keyboard("[ArrowDown]");
				await vi.waitFor(() => {
					expect(page.getByTestId("item-3").element()).toHaveFocus();
				});

				await userEvent.keyboard("[ArrowDown]");
				await vi.waitFor(() => {
					expect(page.getByTestId("submenu-trigger").element()).toHaveFocus();
				});

				await userEvent.keyboard("[ArrowRight]");
				await vi.waitFor(() => {
					expect(page.getByTestId("item-4_1").element()).toHaveFocus();
				});

				await userEvent.keyboard("[Escape]");

				const menus = page.getByRole("menu", { includeHidden: false }).elements();
				await vi.waitFor(() => {
					expect(menus.length).toBe(1);
				});

				expect(menus[0]!.dataset.testid).toBe("menu");
			});

			it("doesn't close the parent menu on Escape while focus is outside the menus", async () => {
				await render(MenuRootBTestMenu, { variant });
				page.getByRole("button", { name: "Toggle" }).element().focus();
				await settle();

				await userEvent.keyboard("[ArrowDown]");
				await expect.element(page.getByTestId("item-1")).toHaveFocus();
				await userEvent.keyboard("[ArrowDown][ArrowDown][ArrowDown]");
				await expect.element(page.getByTestId("submenu-trigger")).toHaveFocus();
				await userEvent.keyboard("[ArrowRight]");
				await expect.element(page.getByTestId("item-4_1")).toHaveFocus();
				(page.getByTestId("item-4_1").element() as HTMLElement).blur();
				expect(document.activeElement).toBe(document.body);

				await userEvent.keyboard("[Escape]");

				await expect.element(page.getByTestId("submenu")).not.toBeInTheDocument();
				expect(page.getByTestId("menu").query()).not.toBe(null);
			});

			it("closes the parent menu when the Escape key is pressed  if `closeParentOnEsc=true`", async () => {
				await render(MenuRootBTestMenu, {
					variant,
					submenuProps: { closeParentOnEsc: true },
				});

				const trigger = page.getByRole("button", { name: "Toggle" }).element();
				trigger.focus();
				await settle();

				await userEvent.keyboard("[ArrowDown]");
				await vi.waitFor(() => {
					expect(page.getByTestId("item-1").element()).toHaveFocus();
				});

				await userEvent.keyboard("[ArrowDown]");
				await vi.waitFor(() => {
					expect(page.getByTestId("item-2").element()).toHaveFocus();
				});

				await userEvent.keyboard("[ArrowDown]");
				await vi.waitFor(() => {
					expect(page.getByTestId("item-3").element()).toHaveFocus();
				});

				await userEvent.keyboard("[ArrowDown]");
				await vi.waitFor(() => {
					expect(page.getByTestId("submenu-trigger").element()).toHaveFocus();
				});

				await userEvent.keyboard("[ArrowRight]");
				await vi.waitFor(() => {
					expect(page.getByRole("menuitem", { name: "Item 4.1" }).element()).toHaveFocus();
				});

				await userEvent.keyboard("[Escape]");
				await settle();

				expect(page.getByRole("menu", { includeHidden: false }).query()).toBe(null);
			});
		});
	});
});
