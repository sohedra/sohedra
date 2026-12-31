// Menu.Root nested popups: the modal prop's warning, the keys that open and close a submenu, portal
// ownership, Escape on a hover-opened submenu, sibling submenus, and a submenu opened in the same
// update as its root. Under fake time the DOM is read with plain `expect`.

import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type {} from "#lib/components/menu/menu-types.js";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { fakeHover } from "../../kit/kit-hover.js";
import { rest, useFakeTime } from "../../kit/kit-time.js";
import MenuRootACases from "./fixtures/menu-root-a-cases.svelte";
import MenuRootANestedModal from "./fixtures/menu-root-a-nested-modal.svelte";
import MenuRootBTestMenu from "./fixtures/menu-root-b-test-menu.svelte";
import MenuSiblingSubmenus from "./fixtures/menu-sibling-submenus.svelte";
import MenuSubmenuSameUpdate from "./fixtures/menu-submenu-same-update.svelte";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe("Menu.Root", () => {
	beforeEach(async () => {
		await userEvent.unhover(document.body);
	});

	it("warns that nested menus ignore the modal prop", async () => {
		const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
		onTestFinished(() => warnSpy.mockRestore());

		await render(MenuRootANestedModal);

		expect(warnSpy).toHaveBeenCalledWith(
			"Sohedra: The `modal` prop of a <Menu.Root> in a submenu or a menubar is ignored. Remove it; the menus of a menubar follow `modal` on <Menubar>.",
		);
	});

	describe.each([
		{ name: "contained triggers", variant: "contained" as const },
		{ name: "detached triggers", variant: "detached" as const },
	])("when using $name", ({ variant }) => {
		describe("nested menus", () => {
			it("closes only a hover-opened submenu on Escape while focus stays on its trigger", async () => {
				await render(MenuRootBTestMenu, {
					variant,
					submenuTriggerProps: { delay: 0 },
				});
				await userEvent.click(page.getByRole("button", { name: "Toggle" }));
				const submenuTrigger = page.getByTestId("submenu-trigger");
				await userEvent.hover(submenuTrigger);
				await expect.element(page.getByTestId("submenu")).toBeInTheDocument();
				(submenuTrigger.element() as HTMLElement).focus();
				await expect.element(page.getByTestId("menu")).toBeVisible();

				await userEvent.keyboard("{Escape}");

				await expect.element(page.getByTestId("submenu")).not.toBeInTheDocument();
				await expect.element(page.getByTestId("menu")).toBeVisible();
			});

			it.each([
				{
					orientation: "vertical",
					direction: "ltr",
					openKey: "ArrowRight",
					closeKey: "ArrowLeft",
				},
				{
					orientation: "vertical",
					direction: "rtl",
					openKey: "ArrowLeft",
					closeKey: "ArrowRight",
				},
				{
					orientation: "horizontal",
					direction: "ltr",
					openKey: "ArrowDown",
					closeKey: "ArrowUp",
				},
				{
					orientation: "horizontal",
					direction: "rtl",
					openKey: "ArrowDown",
					closeKey: "ArrowUp",
				},
			] as const)(
				"opens a nested menu of a $orientation $direction menu with $openKey key and closes it with $closeKey",
				async ({ orientation, direction, openKey, closeKey }) => {
					await render(MenuRootACases, {
						variant,
						direction,
						open: true,
						rootProps: { orientation },
						submenuProps: { orientation },
					});

					const submenuTrigger = page.getByTestId("submenu-trigger").element();

					submenuTrigger.focus();
					await settle();

					await vi.waitFor(() => {
						expect(submenuTrigger).toHaveFocus();
					});

					await userEvent.keyboard(`[${openKey}]`);

					await vi.waitFor(() => page.getByTestId("submenu").element());

					const submenuItem1 = page.getByTestId("item-4_1").element();
					await vi.waitFor(() => {
						expect(submenuItem1).toHaveFocus();
					});

					await userEvent.keyboard(`[${closeKey}]`);

					expect(page.getByTestId("submenu").query()).toBe(null);
					expect(submenuTrigger).toHaveFocus();
				},
			);

			it("opens submenu on click when openOnHover is false", async () => {
				await render(MenuRootACases, {
					variant,
					submenuTriggerProps: { openOnHover: false },
				});

				const mainTrigger = page.getByRole("button", { name: "Toggle" }).element();
				await userEvent.click(mainTrigger);

				const menu = await vi.waitFor(() => page.getByTestId("menu").element());
				expect(page.getByTestId("submenu").query()).toBe(null);

				const submenuTrigger = await vi.waitFor(() =>
					page.getByTestId("submenu-trigger").element(),
				);
				await userEvent.click(submenuTrigger);

				expect(menu).not.toBe(null);
				expect(await vi.waitFor(() => page.getByTestId("item-4_1").element())).toHaveTextContent(
					"Item 4.1",
				);
			});

			it("renders root menu portal ownership without an accessibility role", async () => {
				await render(MenuRootACases, { variant });

				const mainTrigger = page.getByRole("button", { name: "Toggle" }).element();
				await userEvent.click(mainTrigger);

				const menu = await vi.waitFor(() => page.getByTestId("menu").element());
				const menuPortal = menu.closest("[data-sohedra-portal]");
				const menuPortalId = menuPortal?.id ?? "";
				const owner = menu.ownerDocument.querySelector("span[aria-owns]");

				expect(menuPortalId).not.toBe("");
				expect(owner).toHaveAttribute("aria-owns", menuPortalId);
				expect(owner).not.toHaveAttribute("role");
			});

			it("renders submenu portal ownership as an allowed menu child", async () => {
				await render(MenuRootACases, {
					variant,
					submenuTriggerProps: { openOnHover: false },
				});

				const mainTrigger = page.getByRole("button", { name: "Toggle" }).element();
				await userEvent.click(mainTrigger);

				const menu = await vi.waitFor(() => page.getByTestId("menu").element());
				const submenuTrigger = await vi.waitFor(() =>
					page.getByTestId("submenu-trigger").element(),
				);
				await userEvent.click(submenuTrigger);

				const submenu = await vi.waitFor(() => page.getByTestId("submenu").element());
				const submenuPortal = submenu.closest("[data-sohedra-portal]");
				const submenuPortalId = submenuPortal?.id ?? "";
				const owner = menu.querySelector("span[aria-owns]");

				expect(submenuPortalId).not.toBe("");
				expect(owner).toHaveAttribute("role", "group");
				expect(owner).toHaveAttribute("aria-owns", submenuPortalId);
				expect(submenuTrigger).not.toHaveAttribute("aria-owns");
			});

			it("keeps the root menu open when a submenu opens and the trigger `render` element has a custom id", async () => {
				const onOpenChange = vi.fn();
				await render(MenuRootACases, {
					variant,
					rootProps: { onOpenChange },
					customTriggerId: "custom-trigger",
					submenuTriggerProps: { openOnHover: false },
				});

				const mainTrigger = page.getByRole("button", { name: "Toggle" }).element();
				await userEvent.click(mainTrigger);

				await vi.waitFor(() => page.getByTestId("menu").element());

				const submenuTrigger = await vi.waitFor(() =>
					page.getByTestId("submenu-trigger").element(),
				);
				await userEvent.click(submenuTrigger);

				await vi.waitFor(() => page.getByTestId("submenu").element());

				expect(page.getByTestId("menu").element()).not.toBe(null);
				expect(onOpenChange).not.toHaveBeenCalledWith(
					false,
					expect.objectContaining({ reason: REASONS.siblingOpen }),
				);
			});

			it("closes submenus when focus is lost by shift-tabbing from a nested menu", async () => {
				await render(MenuRootACases, { variant });

				const mainTrigger = page.getByRole("button", { name: "Toggle" }).element();
				await userEvent.click(mainTrigger);

				await vi.waitFor(() => page.getByTestId("menu").element());
				expect(page.getByTestId("submenu").query()).toBe(null);

				const submenuTrigger = await vi.waitFor(() =>
					page.getByTestId("submenu-trigger").element(),
				);
				await userEvent.hover(submenuTrigger);

				await vi.waitFor(() => {
					expect(page.getByTestId("submenu").query()).not.toBe(null);
				});

				const submenuItem = await vi.waitFor(() => page.getByTestId("item-4_1").element());
				submenuItem.focus();
				await settle();

				await vi.waitFor(() => {
					expect(submenuItem).toHaveFocus();
				});

				// Shift+Tab should close the submenu and focus should return to the submenu trigger
				await userEvent.keyboard("{Shift>}{Tab}{/Shift}");

				await vi.waitFor(() => {
					expect(page.getByTestId("submenu").query()).toBe(null);
				});

				expect(submenuTrigger).toHaveFocus();
				expect(page.getByTestId("menu").element()).not.toBe(null);
			});

			it("closes the entire tree when clicking outside the deepest submenu", async () => {
				await render(MenuRootACases, { variant, outsideButton: true });

				const trigger = page.getByRole("button", { name: "Toggle" }).element();
				await userEvent.click(trigger);

				const menu = await vi.waitFor(() => page.getByTestId("menu").element());
				// The menu focuses itself a frame after opening; keys sent earlier go to the trigger.
				await vi.waitFor(() => {
					expect(menu).toHaveFocus();
				});

				await userEvent.keyboard("[ArrowDown]");
				await userEvent.keyboard("[ArrowDown]");
				await userEvent.keyboard("[ArrowDown]");
				await userEvent.keyboard("[ArrowDown]");

				const submenuTrigger1 = await vi.waitFor(() =>
					page.getByTestId("submenu-trigger").element(),
				);
				await vi.waitFor(() => {
					expect(submenuTrigger1).toHaveFocus();
				});

				await userEvent.keyboard("[ArrowRight]");
				await vi.waitFor(() => page.getByTestId("submenu").element());
				await vi.waitFor(() => {
					expect(page.getByTestId("item-4_1").element()).toHaveFocus();
				});

				await userEvent.keyboard("[ArrowDown]");
				await userEvent.keyboard("[ArrowDown]");

				const submenuTrigger2 = await vi.waitFor(() =>
					page.getByTestId("nested-submenu-trigger").element(),
				);
				await vi.waitFor(() => {
					expect(submenuTrigger2).toHaveFocus();
				});

				await userEvent.keyboard("[ArrowRight]");
				await vi.waitFor(() => page.getByTestId("nested-submenu").element());

				// The modal menu's backdrop covers the button: the pointer presses there regardless.
				const outside = page.getByTestId("outside").element();
				await userEvent.click(outside, { force: true });

				await vi.waitFor(() => {
					expect(page.getByTestId("menu").query()).toBe(null);
				});
				expect(page.getByTestId("submenu").query()).toBe(null);
				expect(page.getByTestId("nested-submenu").query()).toBe(null);
			});

			it("calls onOpenChange with false exactly once per menu when a submenu item is clicked", async () => {
				const rootOnOpenChange = vi.fn();
				const submenuOnOpenChange = vi.fn();

				await render(MenuRootACases, {
					variant,
					rootProps: { onOpenChange: rootOnOpenChange },
					submenuProps: { onOpenChange: submenuOnOpenChange },
					submenuTriggerProps: { delay: 0, closeDelay: 50 },
				});

				await userEvent.click(page.getByRole("button", { name: "Toggle" }).element());
				await vi.waitFor(() => page.getByTestId("menu").element());

				const submenuTrigger = await vi.waitFor(() =>
					page.getByTestId("submenu-trigger").element(),
				);
				await userEvent.hover(submenuTrigger);

				await vi.waitFor(() => {
					expect(page.getByTestId("submenu").query()).not.toBe(null);
				});

				// Schedule a delayed hover close, then click the item before it fires.
				dispatch(submenuTrigger, "mouseleave");
				dispatch(page.getByTestId("item-4_1").element(), "click");

				await vi.waitFor(() => {
					expect(page.getByTestId("menu").query()).toBe(null);
				});

				// Wait out pending hover close timers; they must not refire a close.
				await wait(100);

				const rootCloseCalls = rootOnOpenChange.mock.calls.filter((args) => args[0] === false);
				const submenuCloseCalls = submenuOnOpenChange.mock.calls.filter(
					(args) => args[0] === false,
				);
				const staleHoverCloseCalls = submenuCloseCalls.filter(
					(args) => args[1].reason === REASONS.triggerHover,
				);
				expect(rootCloseCalls.length).toBe(1);
				expect(submenuCloseCalls.length).toBe(1);
				expect(staleHoverCloseCalls.length).toBe(0);
			});

			it("returns focus to submenu triggers when closing nested menus", async () => {
				await render(MenuRootACases, { variant });

				const trigger = page.getByRole("button", { name: "Toggle" }).element();
				await userEvent.click(trigger);

				const menu = await vi.waitFor(() => page.getByTestId("menu").element());
				// The menu focuses itself a frame after opening; keys sent earlier go to the trigger.
				await vi.waitFor(() => {
					expect(menu).toHaveFocus();
				});

				await userEvent.keyboard("[ArrowDown]");
				await userEvent.keyboard("[ArrowDown]");
				await userEvent.keyboard("[ArrowDown]");
				await userEvent.keyboard("[ArrowDown]");

				const submenuTrigger = await vi.waitFor(() =>
					page.getByTestId("submenu-trigger").element(),
				);
				await vi.waitFor(() => {
					expect(submenuTrigger).toHaveFocus();
				});

				await userEvent.keyboard("[ArrowRight]");

				const nestedSubmenuTrigger = await vi.waitFor(() =>
					page.getByTestId("nested-submenu-trigger").element(),
				);
				await vi.waitFor(() => {
					expect(page.getByTestId("item-4_1").element()).toHaveFocus();
				});
				await userEvent.keyboard("[ArrowDown]");
				await userEvent.keyboard("[ArrowDown]");

				await vi.waitFor(() => {
					expect(nestedSubmenuTrigger).toHaveFocus();
				});

				await userEvent.keyboard("[ArrowRight]");
				await vi.waitFor(() => page.getByTestId("nested-submenu").element());
				await vi.waitFor(() => {
					expect(page.getByTestId("item-4_3_1").element()).toHaveFocus();
				});

				await userEvent.keyboard("[ArrowLeft]");

				await vi.waitFor(() => {
					expect(page.getByTestId("nested-submenu").query()).toBe(null);
				});
				expect(nestedSubmenuTrigger).toHaveFocus();

				await userEvent.keyboard("[ArrowLeft]");

				await vi.waitFor(() => {
					expect(page.getByTestId("submenu").query()).toBe(null);
				});
				expect(submenuTrigger).toHaveFocus();
			});
		});
	});

	describe("sibling submenus", () => {
		useFakeTime();

		it("keeps a pending hover open on a closed, kept-mounted submenu when a sibling opens", async () => {
			const onSecondOpenChange = vi.fn();
			const screen = await render(MenuSiblingSubmenus, { onSecondOpenChange });
			await settle();
			expect(page.getByTestId("second-popup").element()).not.toHaveAttribute("data-open");
			expect(page.getByTestId("first-popup").query()).toBe(null);

			// Fake time: the second submenu's open delay doesn't end before the first one opens.
			fakeHover(page.getByRole("menuitem", { name: "Second" }).element());
			screen.component.openFirst();
			await settle();
			expect(page.getByTestId("first-popup").query()).not.toBe(null);
			expect(onSecondOpenChange).not.toHaveBeenCalled();

			await rest(200);

			expect(onSecondOpenChange).toHaveBeenCalledWith(true, expect.anything());
			expect(page.getByTestId("second-popup").element()).toHaveAttribute("data-open");
		});
	});

	describe("when a submenu opens in the same update as its root", () => {
		/** Opens the menu and its submenu in one update, then moves focus to the body. */
		async function openBothThenBlur(screen: { rerender(props: { open: boolean }): Promise<void> }) {
			await screen.rerender({ open: true });
			await expect.element(page.getByTestId("submenu")).toHaveAttribute("data-open");
			const submenuTrigger = page.getByTestId("submenu-trigger");
			await expect.element(submenuTrigger).toHaveFocus();
			(submenuTrigger.element() as HTMLElement).blur();
			expect(document.activeElement).toBe(document.body);
		}

		it("requests the submenu's dismissal on Escape from the body", async () => {
			const onSubmenuOpenChange = vi.fn();
			const screen = await render(MenuSubmenuSameUpdate, {
				open: false,
				onSubmenuOpenChange,
			});
			await openBothThenBlur(screen);

			await userEvent.keyboard("[Escape]");

			expect(onSubmenuOpenChange.mock.calls.length).toBe(1);
			expect(onSubmenuOpenChange.mock.calls[0]![0]).toBe(false);
			expect(onSubmenuOpenChange.mock.calls[0]![1].reason).toBe(REASONS.escapeKey);
		});

		it("closes the submenu on Escape from the body when the root cancels its dismissal", async () => {
			const screen = await render(MenuSubmenuSameUpdate, {
				open: false,
				submenuFollows: true,
				cancelRootEscape: true,
			});
			await openBothThenBlur(screen);

			await userEvent.keyboard("[Escape]");
			await settle();

			expect(page.getByTestId("submenu").element()).not.toHaveAttribute("data-open");
			expect(page.getByTestId("menu").element()).toHaveAttribute("data-open");
		});
	});
});
