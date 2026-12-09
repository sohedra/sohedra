// Menu.Root focus: returns and keeps focus across Shift+Tab closes, the first or last item on a
// keyboard open, focus guards, a screen reader press on another trigger, and focus left outside
// while a kept-mounted submenu reopens on hover.

import { createRawSnippet } from "svelte";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, server, userEvent } from "vitest/browser";

import { Menu } from "#lib/components/menu/index.js";
import type { MenuRootChangeEventDetails } from "#lib/components/menu/menu-types.js";

import { dispatch, moveOnto, screenReaderPress } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { injectStyle } from "../../kit/kit-style.js";
import MenuDemo from "./fixtures/menu-demo.svelte";
import MenuHandleRequests from "./fixtures/menu-handle-requests.svelte";
import MenuRootAControlledFocusOut from "./fixtures/menu-root-a-controlled-focus-out.svelte";
import MenuRootASimpleMenu from "./fixtures/menu-root-a-simple-menu.svelte";
import MenuRootBTestMenu from "./fixtures/menu-root-b-test-menu.svelte";
import MenuRootCTestMenu from "./fixtures/menu-root-c-test-menu.svelte";

/** Static JSX siblings of MenuRootBTestMenu. */
function html(markup: string) {
	return createRawSnippet(() => ({ render: () => markup }));
}

describe("Menu.Root", () => {
	beforeEach(async () => {
		await userEvent.unhover(document.body);
	});

	it("returns focus on Escape after a controlled root ignores a Shift+Tab close", async () => {
		await render(MenuRootAControlledFocusOut);
		const trigger = page.getByRole("button", { name: "Toggle" }).element();
		await userEvent.click(trigger);
		await vi.waitFor(() => {
			expect(page.getByRole("menu").element()).toHaveFocus();
		});

		await userEvent.tab({ shift: true });
		expect(trigger).toHaveFocus();
		expect(trigger).toHaveAttribute("aria-expanded", "true");

		await userEvent.keyboard("{ArrowDown}");
		await vi.waitFor(() => {
			expect(page.getByRole("menuitem").element()).toHaveFocus();
		});

		await userEvent.keyboard("{Escape}");
		await vi.waitFor(() => {
			expect(page.getByRole("menu").query()).toBe(null);
		});
		expect(trigger).toHaveFocus();
	});

	it("keeps focus in the menu when a Shift+Tab close is canceled", async () => {
		await render(MenuRootASimpleMenu, {
			rootProps: {
				defaultOpen: true,
				onOpenChange: (open: boolean, details: MenuRootChangeEventDetails) => {
					if (!open) {
						details.cancel();
					}
				},
			},
		});

		const menu = page.getByRole("menu").element();
		await vi.waitFor(() => {
			expect(menu).toHaveFocus();
		});

		await userEvent.tab({ shift: true });

		expect(menu).toHaveFocus();
		expect(page.getByRole("button", { name: "Toggle" }).element()).toHaveAttribute(
			"aria-expanded",
			"true",
		);
	});

	describe.each([
		{ name: "contained triggers", variant: "contained" as const },
		{ name: "detached triggers", variant: "detached" as const },
	])("when using $name", ({ variant }) => {
		describe("focus management", () => {
			it("focuses the first item after the menu is opened by keyboard", async () => {
				await render(MenuRootBTestMenu, { variant });

				const trigger = page.getByRole("button", { name: "Toggle" }).element();
				trigger.focus();
				await settle();

				await userEvent.keyboard("[Enter]");

				const [firstItem, ...otherItems] = page.getByRole("menuitem").elements();
				await vi.waitFor(() => {
					expect(firstItem.tabIndex).toBe(0);
				});
				otherItems.forEach((item) => {
					expect(item.tabIndex).toBe(-1);
				});
			});

			it("focuses the first item when down arrow key opens the menu", async () => {
				await render(MenuRootBTestMenu, { variant });

				const trigger = page.getByRole("button", { name: "Toggle" }).element();
				trigger.focus();
				await settle();

				await userEvent.keyboard("[ArrowDown]");

				const [firstItem, ...otherItems] = page.getByRole("menuitem").elements();
				await vi.waitFor(() => expect(firstItem).toHaveFocus());
				expect(firstItem.tabIndex).toBe(0);
				otherItems.forEach((item) => {
					expect(item.tabIndex).toBe(-1);
				});
			});

			it("focuses the last item when up arrow key opens the menu", async () => {
				await render(MenuRootBTestMenu, { variant });

				const trigger = page.getByRole("button", { name: "Toggle" }).element();

				trigger.focus();
				await settle();

				await userEvent.keyboard("[ArrowUp]");

				const items = page.getByRole("menuitem").elements();
				await vi.waitFor(() => {
					expect(items[4]).toHaveFocus();
				});

				expect(items[4].tabIndex).toBe(0);
				[items[0], items[1], items[2], items[3]].forEach((item) => {
					expect(item.tabIndex).toBe(-1);
				});
			});

			it("focuses the trigger after the menu is closed", async () => {
				await render(MenuRootBTestMenu, {
					variant,
					before: html('<input type="text" />'),
					after: html('<input type="text" />'),
				});

				const button = page.getByRole("button", { name: "Toggle" }).element();
				await userEvent.click(button);

				// As `findAllByRole`: waits for at least one.
				const menuItem = await vi.waitFor(() => {
					const found = page.getByRole("menuitem").elements();
					expect(found.length).toBeGreaterThan(0);
					return found;
				});
				await userEvent.click(menuItem[0]);

				expect(button).toHaveFocus();
			});

			// WebKit: list navigation ignores a mousemove without movement there (the
			// `isStationaryWebKitPointer`), and `user.hover` dispatches one, so the item never
			// highlights.
			it.skipIf(server.browser === "webkit")(
				"focuses the trigger after Escape when the closing menu receives mouseleave",
				async () => {
					globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;

					injectStyle(`
          .transition-test-indicator {
            transition:
              transform 100ms ease-out,
              opacity 100ms ease-out;
          }

          .transition-test-indicator[data-ending-style] {
            opacity: 0;
            transform: scale(0.98);
          }
        `);

					await render(MenuRootBTestMenu, {
						variant,
						popupProps: { class: "transition-test-indicator" },
					});

					const button = page.getByRole("button", { name: "Toggle" }).element();
					await userEvent.click(button);

					const firstItem = await vi.waitFor(() => page.getByTestId("item-1").element());
					await userEvent.hover(firstItem);

					await vi.waitFor(() => {
						expect(firstItem).toHaveFocus();
					});

					await userEvent.keyboard("[Escape]");

					// During an exit transition, the positioner can receive a mouseleave after Escape
					// when pointer-events change while the pointer rests over the popup.
					dispatch(page.getByTestId("menu-positioner").element(), "mouseleave", {
						relatedTarget: document.body,
					});

					await vi.waitFor(() => {
						expect(page.getByRole("menu").query()).toBe(null);
					});
					expect(button).toHaveFocus();
				},
			);

			it("focuses the trigger after the menu is closed but not unmounted", async () => {
				await render(MenuRootBTestMenu, {
					variant,
					portalProps: { keepMounted: true },
					before: html('<input type="text" />'),
					after: html('<input type="text" />'),
				});

				const button = page.getByRole("button", { name: "Toggle" }).element();
				await userEvent.click(button);

				// As `findAllByRole`: waits for at least one.
				const menuItem = await vi.waitFor(() => {
					const found = page.getByRole("menuitem").elements();
					expect(found.length).toBeGreaterThan(0);
					return found;
				});
				await userEvent.click(menuItem[0]);

				await vi.waitFor(() => {
					expect(button).toHaveFocus();
				});
			});
		});

		describe("focus guards", () => {
			it("closes the menu and moves focus to the next element when tabbing forward from the open menu", async () => {
				await render(MenuRootBTestMenu, {
					variant,
					rootProps: { modal: false },
					before: html("<input />"),
					after: html('<input data-testid="after" />'),
				});

				const trigger = page.getByRole("button", { name: "Toggle" }).element();
				await userEvent.click(trigger);

				await vi.waitFor(() => page.getByTestId("menu").element());

				const menuItem = page.getByTestId("item-1").element();
				menuItem.focus();
				await settle();

				await userEvent.tab();

				expect(page.getByTestId("after").element()).toHaveFocus();
				await vi.waitFor(() => {
					expect(page.getByTestId("menu").query()).toBe(null);
				});
			});

			it("closes the menu and moves focus to the trigger when shift-tabbing from the open menu", async () => {
				await render(MenuRootBTestMenu, {
					variant,
					before: html('<input data-testid="before" />'),
					after: html("<input />"),
				});

				const trigger = page.getByRole("button", { name: "Toggle" }).element();
				await userEvent.click(trigger);

				await vi.waitFor(() => page.getByTestId("menu").element());

				const menuItem = page.getByTestId("item-1").element();
				menuItem.focus();
				await settle();

				await userEvent.keyboard("{Shift>}{Tab}{/Shift}");

				await vi.waitFor(() => {
					expect(trigger).toHaveFocus();
				});

				await vi.waitFor(() => {
					expect(page.getByTestId("menu").query()).toBe(null);
				});
			});
		});
	});

	it("does not leave a tabbable item after tabbing out of a keepMounted menu before close", async () => {
		const { component } = await render(MenuRootCTestMenu, {
			variant: "detached",
			rootProps: { modal: false },
			portalProps: { keepMounted: true },
			wrap: "inputs",
		});

		const trigger = page.getByRole("button", { name: "Toggle" }).element();
		trigger.focus();
		await settle();
		await userEvent.keyboard("[Enter]");

		const menuItem = await vi.waitFor(() => page.getByTestId("item-1").element());
		await vi.waitFor(() => {
			expect(menuItem).toHaveFocus();
		});
		expect(menuItem).toHaveAttribute("tabindex", "0");

		await userEvent.tab();

		await vi.waitFor(() => {
			expect(page.getByTestId("after").element()).toHaveFocus();
		});

		component.close();
		await settle();

		await vi.waitFor(() => {
			expect(page.getByTestId("menu").element()).not.toHaveAttribute("data-open");
		});
		expect(menuItem).toHaveAttribute("tabindex", "-1");
	});

	it("keeps focus in the popup when a screen reader press moves it to another trigger", async () => {
		await render(MenuHandleRequests, {
			handle: Menu.createHandle(),
			triggers: [
				{ id: "trigger-a", text: "Trigger A" },
				{ id: "trigger-b", text: "Trigger B" },
			],
		});

		screenReaderPress(page.getByRole("button", { name: "Trigger A" }));
		await expect.element(page.getByRole("menuitem", { name: "Item" })).toHaveFocus();

		const triggerB = page.getByRole("button", { name: "Trigger B" });
		screenReaderPress(triggerB);
		expect(triggerB.element()).toHaveAttribute("aria-expanded", "true");

		await expect.element(page.getByRole("menuitem", { name: "Item" })).toHaveFocus();
	});

	it("leaves focus outside the menu when a kept-mounted submenu reopens on hover", async () => {
		await render(MenuDemo, {
			open: true,
			rootProps: { modal: false, highlightItemOnHover: false },
			items: [{ label: "Item" }],
			submenuProps: {},
			submenuTriggerProps: { delay: 0 },
			submenuPortalProps: { keepMounted: true },
			submenuItems: [{ label: "Submenu item" }],
		});
		const outside = page.getByRole("button", { name: "Outside" });
		const submenuTrigger = page.getByRole("menuitem", { name: "More" });

		// Pressing its trigger opens and closes the submenu, then focus leaves the menu.
		dispatch(submenuTrigger, "mousedown");
		await expect.element(submenuTrigger).toHaveAttribute("aria-expanded", "true");
		dispatch(submenuTrigger, "mousedown");
		await expect.element(submenuTrigger).toHaveAttribute("aria-expanded", "false");
		(outside.element() as HTMLElement).focus();

		moveOnto(submenuTrigger);
		await expect.element(submenuTrigger).toHaveAttribute("aria-expanded", "true");

		expect(outside.element()).toHaveFocus();
	});
});
