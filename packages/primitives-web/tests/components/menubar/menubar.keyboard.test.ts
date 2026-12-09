// Menubar keyboard: should navigate between menubar items with arrow keys; moves focus to the first
// and last triggers with Home and End; should open the menu with Space key; should navigate within
// the menu using arrow keys; should open the submenu with right arrow key; should close the menu…

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { settle } from "../../kit/kit-frames.js";
import MenubarDemo from "./fixtures/menubar-demo.svelte";
import MenubarMenus, { type MenuSpec } from "./fixtures/menubar-menus.svelte";

const fileMenu = (overrides: Partial<MenuSpec> = {}): MenuSpec => ({
	label: "File",
	triggerTestId: "file-trigger",
	menuTestId: "file-menu",
	items: [{ label: "Open" }],
	...overrides,
});

async function resetBrowserPointer() {
	await userEvent.unhover(document.body);
}

describe("Menubar", () => {
	beforeEach(async () => {
		await resetBrowserPointer();
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe.each([
		{ name: "contained triggers", variant: "contained" },
		{ name: "detached triggers", variant: "detached" },
		{ name: "multiple contained triggers", variant: "multiple" },
	] as const)("when using $name", ({ variant }) => {
		const renderMenubar = (props: Record<string, unknown> = {}) =>
			render(MenubarDemo, { variant, ...props });

		describe("keyboard interactions", () => {
			it("should navigate between menubar items with arrow keys", async () => {
				await renderMenubar();

				const fileTrigger = page.getByTestId("file-trigger").element();
				const editTrigger = page.getByTestId("edit-trigger").element();

				fileTrigger.focus();
				await settle();

				await vi.waitFor(() => {
					expect(fileTrigger).toHaveFocus();
				});

				await userEvent.keyboard("{ArrowRight}");

				await vi.waitFor(() => {
					expect(editTrigger).toHaveFocus();
				});
			});

			it("moves focus to the first and last triggers with Home and End", async () => {
				await renderMenubar();

				const fileTrigger = page.getByTestId("file-trigger").element();
				const viewTrigger = page.getByTestId("view-trigger").element();

				fileTrigger.focus();
				await settle();

				await userEvent.keyboard("{End}");
				await vi.waitFor(() => {
					expect(viewTrigger).toHaveFocus();
				});

				await userEvent.keyboard("{Home}");
				await vi.waitFor(() => {
					expect(fileTrigger).toHaveFocus();
				});
			});

			it("should open the menu with Space key", async () => {
				await renderMenubar();

				page.getByTestId("file-trigger").element().focus();
				await settle();

				await userEvent.keyboard(" ");

				await vi.waitFor(() => {
					expect(page.getByTestId("file-menu").query()).not.toBe(null);
				});
			});

			it("should navigate within the menu using arrow keys", async () => {
				await renderMenubar();

				page.getByTestId("file-trigger").element().focus();
				await settle();
				await userEvent.keyboard("{Enter}");

				await vi.waitFor(() => {
					expect(page.getByTestId("file-menu").query()).not.toBe(null);
				});

				// First item should be focused automatically
				await vi.waitFor(() => {
					expect(page.getByTestId("file-item-1").element()).toHaveFocus();
				});

				await userEvent.keyboard("{ArrowDown}");
				await vi.waitFor(() => {
					expect(page.getByTestId("file-item-2").element()).toHaveFocus();
				});

				await userEvent.keyboard("{ArrowDown}");
				await vi.waitFor(() => {
					expect(page.getByTestId("share-trigger").element()).toHaveFocus();
				});
			});

			it("should open the submenu with right arrow key", async () => {
				await renderMenubar();

				page.getByTestId("file-trigger").element().focus();
				await settle();
				await userEvent.keyboard("{Enter}");
				await vi.waitFor(() => {
					expect(page.getByTestId("file-menu").query()).not.toBe(null);
				});

				await vi.waitFor(() => {
					expect(page.getByTestId("file-item-1").element()).toHaveFocus();
				});

				await userEvent.keyboard("{ArrowDown}");
				await vi.waitFor(() => {
					expect(page.getByTestId("file-item-2").element()).toHaveFocus();
				});

				await userEvent.keyboard("{ArrowDown}");
				await vi.waitFor(() => {
					expect(page.getByTestId("share-trigger").element()).toHaveFocus();
				});

				// Arrow right should open submenu
				await userEvent.keyboard("{ArrowRight}");

				await vi.waitFor(() => {
					expect(page.getByTestId("share-menu").query()).not.toBe(null);
				});

				// First submenu item should be focused
				await vi.waitFor(() => {
					expect(page.getByTestId("share-item-1").element()).toHaveFocus();
				});
			});

			it("should close the menu with Escape key", async () => {
				await renderMenubar();

				page.getByTestId("file-trigger").element().focus();
				await settle();

				await userEvent.keyboard("{Enter}");

				await vi.waitFor(() => {
					expect(page.getByTestId("file-menu").query()).not.toBe(null);
				});

				await userEvent.keyboard("{Escape}");

				await vi.waitFor(() => {
					expect(page.getByTestId("file-menu").query()).toBe(null);
				});
			});

			it("should close submenu with left arrow key and return focus to submenu trigger", async () => {
				await renderMenubar();

				page.getByTestId("file-trigger").element().focus();
				await settle();
				await userEvent.keyboard("{Enter}");
				await vi.waitFor(() => {
					expect(page.getByTestId("file-item-1").element()).toHaveFocus();
				});

				await userEvent.keyboard("{ArrowDown}");
				await vi.waitFor(() => {
					expect(page.getByTestId("file-item-2").element()).toHaveFocus();
				});

				await userEvent.keyboard("{ArrowDown}");

				const shareTrigger = page.getByTestId("share-trigger").element();
				await vi.waitFor(() => {
					expect(shareTrigger).toHaveFocus();
				});

				await userEvent.keyboard("{ArrowRight}");
				await vi.waitFor(() => {
					expect(page.getByTestId("share-menu").query()).not.toBe(null);
				});
				// The submenu focuses its first item a frame after opening.
				await vi.waitFor(() => {
					expect(page.getByTestId("share-item-1").element()).toHaveFocus();
				});

				await userEvent.keyboard("{ArrowLeft}");

				await vi.waitFor(() => {
					expect(page.getByTestId("share-menu").query()).toBe(null);
				});

				expect(shareTrigger).toHaveFocus();
			});

			it("should navigate between menus using left/right arrow keys when menus are open", async () => {
				await renderMenubar();

				page.getByTestId("file-trigger").element().focus();
				await settle();
				await userEvent.keyboard("{Enter}");

				await vi.waitFor(() => {
					expect(page.getByTestId("file-menu").query()).not.toBe(null);
				});

				// A real key press: focusing the next trigger opens its menu only as keyboard
				// (`:focus-visible`) focus, which simulated keys don't make after earlier real clicks.
				await userEvent.keyboard("{ArrowRight}");

				await vi.waitFor(() => {
					expect(page.getByTestId("file-menu").query()).toBe(null);
				});
				await vi.waitFor(() => {
					expect(page.getByTestId("edit-menu").query()).not.toBe(null);
				});
			});
		});

		describe("mixed mouse and keyboard interactions", () => {
			it("should allow keyboard navigation after opening a menu with mouse click", async () => {
				await renderMenubar();

				await userEvent.click(page.getByTestId("file-trigger").element());

				await vi.waitFor(() => {
					expect(page.getByTestId("file-menu").query()).not.toBe(null);
				});

				await userEvent.keyboard("{ArrowDown}");
				await vi.waitFor(() => {
					expect(page.getByTestId("file-item-1").element()).toHaveFocus();
				});

				await userEvent.keyboard("{ArrowDown}");
				await vi.waitFor(() => {
					expect(page.getByTestId("file-item-2").element()).toHaveFocus();
				});
			});

			it("should allow clicking a menu trigger then navigating to another menu with keyboard", async () => {
				await renderMenubar();

				await userEvent.click(page.getByTestId("file-trigger").element());

				await vi.waitFor(() => {
					expect(page.getByTestId("file-menu").query()).not.toBe(null);
				});

				// A real key press: focusing the next trigger opens its menu only as keyboard
				// (`:focus-visible`) focus, which simulated keys don't make after earlier real clicks.
				await userEvent.keyboard("{ArrowRight}");

				await vi.waitFor(() => {
					expect(page.getByTestId("file-menu").query()).toBe(null);
				});
				await vi.waitFor(() => {
					expect(page.getByTestId("edit-menu").query()).not.toBe(null);
				});
			});
		});

		describe("prop: loopFocus", () => {
			describe("when loopFocus == true", () => {
				it("should loop around to the first item after the last one", async () => {
					await renderMenubar({ loopFocus: true });

					const firstItem = page.getByTestId("file-trigger").element();
					firstItem.focus();
					await settle();

					await userEvent.keyboard("{ArrowRight}");
					await userEvent.keyboard("{ArrowRight}");

					const lastItem = page.getByTestId("view-trigger").element();
					await vi.waitFor(() => expect(lastItem).toHaveFocus());

					await userEvent.keyboard("{ArrowRight}");
					await vi.waitFor(() => expect(firstItem).toHaveFocus());
				});

				it("should loop around to the last item after the first one", async () => {
					await renderMenubar({ loopFocus: true });

					const fileTrigger = page.getByTestId("file-trigger").element();
					fileTrigger.focus();
					await settle();

					await vi.waitFor(() => {
						expect(fileTrigger).toHaveFocus();
					});

					await userEvent.keyboard("{ArrowLeft}");
					await vi.waitFor(() => {
						expect(page.getByTestId("view-trigger").element()).toHaveFocus();
					});
				});
			});

			describe("when loopFocus == false", () => {
				it("should stay on the last item when navigating beyond it", async () => {
					await renderMenubar({ loopFocus: false });

					page.getByTestId("file-trigger").element().focus();
					await settle();

					await userEvent.keyboard("{ArrowRight}");
					await vi.waitFor(() => {
						expect(page.getByTestId("edit-trigger").query()).not.toBe(null);
					});

					await userEvent.keyboard("{ArrowRight}");

					const lastItem = page.getByTestId("view-trigger").element();
					await vi.waitFor(() => {
						expect(lastItem).toHaveFocus();
					});

					await userEvent.keyboard("{ArrowRight}");
					await vi.waitFor(() => {
						expect(lastItem).toHaveFocus();
					});
				});

				it("should stay on the first item when navigating before it", async () => {
					await renderMenubar({ loopFocus: false });

					const firstItem = page.getByTestId("file-trigger").element();
					firstItem.focus();
					await settle();

					await userEvent.keyboard("{ArrowLeft}");
					expect(firstItem).toHaveFocus();
				});
			});
		});
	});

	describe("role", () => {
		it("moves between triggers with the main-axis arrow keys when vertical", async () => {
			await render(MenubarMenus, {
				menubar: { orientation: "vertical" },
				menus: [
					{
						label: "File",
						triggerTestId: "first-trigger",
						items: [{ label: "New" }],
					},
					{
						label: "Edit",
						triggerTestId: "second-trigger",
						items: [{ label: "Undo" }],
					},
				],
			});

			page.getByTestId("first-trigger").element().focus();
			await settle();

			await userEvent.keyboard("[ArrowDown]");

			await vi.waitFor(() => expect(page.getByTestId("second-trigger").element()).toHaveFocus());
			expect(page.getByRole("menu").query()).toBe(null);
		});

		it.each([
			{ direction: "ltr", openKey: "ArrowRight", oppositeKey: "ArrowLeft" },
			{ direction: "rtl", openKey: "ArrowLeft", oppositeKey: "ArrowRight" },
		] as const)(
			"opens a menu of a vertical $direction menubar with $openKey",
			async ({ direction, openKey, oppositeKey }) => {
				await render(MenubarMenus, {
					direction,
					menubar: { orientation: "vertical" },
					menus: [
						{
							label: "File",
							triggerTestId: "first-trigger",
							items: [{ label: "New" }],
						},
					],
				});

				page.getByTestId("first-trigger").element().focus();
				await settle();

				await userEvent.keyboard(`[${oppositeKey}]`);
				expect(page.getByRole("menu").query()).toBe(null);

				await userEvent.keyboard(`[${openKey}]`);

				await vi.waitFor(() => page.getByRole("menu").element());
			},
		);
	});

	it("closes open submenus when navigating to the next menubar item with ArrowRight", async () => {
		const rootOnOpenChange = vi.fn();
		const submenuOnOpenChange = vi.fn();
		const nextOnOpenChange = vi.fn();

		await render(MenubarMenus, {
			menus: [
				{
					label: "File",
					triggerTestId: "menubar-file-trigger",
					menuTestId: "menubar-file-menu",
					onOpenChange: rootOnOpenChange,
					items: [{ label: "Item 1", testId: "menubar-file-item" }],
					submenu: {
						label: "Share",
						triggerTestId: "menubar-submenu-trigger",
						menuTestId: "menubar-submenu-menu",
						onOpenChange: submenuOnOpenChange,
						items: [{ label: "Email", testId: "menubar-submenu-item" }],
					},
				},
				{
					label: "Edit",
					triggerTestId: "menubar-next-trigger",
					menuTestId: "menubar-next-menu",
					onOpenChange: nextOnOpenChange,
					items: [{ label: "Edit Item" }],
				},
			],
		});

		page.getByTestId("menubar-file-trigger").element().focus();
		await settle();
		await userEvent.keyboard("{Enter}");
		await vi.waitFor(() => page.getByTestId("menubar-file-menu").element());

		await vi.waitFor(() => {
			expect(page.getByTestId("menubar-file-item").element()).toHaveFocus();
		});

		await userEvent.keyboard("{ArrowDown}");
		await vi.waitFor(() => {
			expect(page.getByTestId("menubar-submenu-trigger").element()).toHaveFocus();
		});

		await userEvent.keyboard("{ArrowRight}");
		await vi.waitFor(() => page.getByTestId("menubar-submenu-menu").element());

		await vi.waitFor(() => {
			expect(page.getByTestId("menubar-submenu-item").element()).toHaveFocus();
		});

		// A real key press: the next trigger's focus opens its menu only as keyboard focus.
		await userEvent.keyboard("{ArrowRight}");

		await vi.waitFor(() => page.getByTestId("menubar-next-menu").element());

		await vi.waitFor(() => {
			expect(page.getByTestId("menubar-submenu-menu").query()).toBe(null);
		});

		await vi.waitFor(() => {
			expect(page.getByTestId("menubar-file-menu").query()).toBe(null);
		});

		expect(submenuOnOpenChange.mock.lastCall?.[0]).toBe(false);
		expect(rootOnOpenChange.mock.lastCall?.[0]).toBe(false);
		expect(nextOnOpenChange.mock.lastCall?.[0]).toBe(true);
	});

	it("keeps the group instant type when an arrow key opens a menu in it", async () => {
		await render(MenubarMenus, { menus: [fileMenu()] });

		page.getByTestId("file-trigger").element().focus();
		await userEvent.keyboard("{ArrowDown}");

		await expect.element(page.getByTestId("file-menu")).toHaveAttribute("data-instant", "group");
	});
});

describe("filterable menubar menus", () => {
	beforeEach(async () => {
		await resetBrowserPointer();
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	it.each(["horizontal", "vertical"] as const)(
		"preserves %s trigger navigation",
		async (orientation) => {
			await render(MenubarMenus, {
				menubar: { orientation },
				menus: [
					{
						label: "File",
						filter: { inputLabel: "Filter file actions" },
						items: [{ label: "New file" }, { label: "Open file" }],
					},
					{ label: "Edit", items: [{ label: "Copy" }] },
				],
			});
			const file = page.getByRole("menuitem", { name: "File" }).element();
			const edit = page.getByRole("menuitem", { name: "Edit" }).element();
			const nextKey = orientation === "vertical" ? "[ArrowDown]" : "[ArrowRight]";
			const openKey = orientation === "vertical" ? "[ArrowRight]" : "[ArrowDown]";
			file.focus();
			await settle();
			await userEvent.keyboard(nextKey);
			await vi.waitFor(() => expect(edit).toHaveFocus());
			expect(page.getByRole("searchbox").query()).toBe(null);

			file.focus();
			await settle();
			await userEvent.keyboard(openKey);
			const input = await vi.waitFor(() => page.getByRole("searchbox").element());
			await vi.waitFor(() => expect(input).toHaveFocus());
			expect(page.getByRole("menuitem", { name: "New file" }).element()).toHaveAttribute(
				"data-highlighted",
			);
		},
	);
});
