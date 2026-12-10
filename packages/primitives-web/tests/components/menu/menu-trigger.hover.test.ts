// Menu.Trigger hover: opens when the trigger is hovered and closes when it is no longer hovered;
// opens the submenu on hover with zero delay; does not clear body pointer-events styles when
// closing a scoped submenu; scopes submenu safePolygon pointer events to the parent menu with…

import { MENU_PATIENT_CLICK_THRESHOLD as PATIENT_CLICK_THRESHOLD } from "@sohedra/primitives-core/menu";
import testingUserEvent from "@testing-library/user-event";
import { flushSync } from "svelte";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type {} from "#lib/components/menu/menu-types.js";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { rest, useFakeTime } from "../../kit/kit-time.js";
import MenuRootCHoverModal from "./fixtures/menu-root-c-hover-modal.svelte";
import MenuRootCTestMenu from "./fixtures/menu-root-c-test-menu.svelte";

function enterWithMouse(element: Element, init?: MouseEventInit) {
	dispatch(element, "pointerenter", { pointerType: "mouse", ...init });
	dispatch(element, "mouseenter", init);
	dispatch(element, "mousemove", init);
}

/** Static JSX siblings of MenuRootBTestMenu. */
function moveMouse(from: Element, to: Element) {
	dispatch(from, "pointerleave", { pointerType: "mouse", relatedTarget: to });
	dispatch(from, "mouseleave", { relatedTarget: to });
	dispatch(to, "pointerenter", { pointerType: "mouse", relatedTarget: from });
	dispatch(to, "mouseenter", { relatedTarget: from });
	dispatch(to, "mousemove");
}

/**
 * `@testing-library/user-event`'s direct hover, flushing Svelte after it: every call sets up a fresh
 * instance that doesn't know where the pointer was, as in the original's tests.
 */
const simulatedUser = {
	async hover(element: Element) {
		await testingUserEvent.hover(element);
		flushSync();
	},
};

describe("Menu.Root", () => {
	beforeEach(async () => {
		await userEvent.unhover(document.body);
	});

	describe.each([
		{ name: "contained triggers", variant: "contained" as const },
		{ name: "detached triggers", variant: "detached" as const },
	])("when using $name", ({ variant }) => {
		describe("prop: openOnHover", () => {
			it("opens when the trigger is hovered and closes when it is no longer hovered", async () => {
				await render(MenuRootCTestMenu, {
					variant,
					triggerProps: { openOnHover: true, delay: 0 },
				});

				const trigger = page.getByRole("button", { name: "Toggle" }).element();

				trigger.focus();
				await settle();

				enterWithMouse(trigger);

				await vi.waitFor(() => {
					expect(page.getByRole("menu").query()).not.toBe(null);
				});

				moveMouse(trigger, document.body);

				await vi.waitFor(() => {
					expect(page.getByRole("menu").query()).toBe(null);
				});
			});

			it("opens the submenu on hover with zero delay", async () => {
				await render(MenuRootCTestMenu, {
					variant: "contained",
					rootProps: { defaultOpen: true },
					submenuTriggerProps: { delay: 0 },
				});

				const submenuTrigger = page.getByTestId("submenu-trigger").element();

				await simulatedUser.hover(submenuTrigger);

				await vi.waitFor(() => {
					expect(page.getByTestId("submenu").query()).not.toBe(null);
				});
			});

			it("does not clear body pointer-events styles when closing a scoped submenu", async () => {
				await render(MenuRootCTestMenu, {
					variant,
					rootProps: { defaultOpen: true },
					submenuTriggerProps: { delay: 0, closeDelay: 0 },
				});

				const submenuTrigger = page.getByTestId("submenu-trigger").element();
				await simulatedUser.hover(submenuTrigger);

				await vi.waitFor(() => {
					expect(page.getByTestId("submenu").query()).not.toBe(null);
				});

				const previousBodyPointerEvents = document.body.style.pointerEvents;
				try {
					document.body.style.pointerEvents = "none";

					const sibling = page.getByTestId("item-2").element();
					// Use fireEvent to bypass pointer-events checks during safe-polygon pointer events
					// mutation
					dispatch(sibling, "mousemove");

					await vi.waitFor(() => {
						expect(page.getByTestId("submenu").query()).toBe(null);
					});

					expect(document.body.style.pointerEvents).toBe("none");
				} finally {
					document.body.style.pointerEvents = previousBodyPointerEvents;
				}
			});

			it("scopes submenu safePolygon pointer events to the parent menu with keepMounted portal", async () => {
				await render(MenuRootCTestMenu, {
					variant,
					rootProps: { defaultOpen: true },
					content: "keep-mounted-submenu",
				});

				const submenuTrigger = page.getByTestId("submenu-trigger").element();
				await simulatedUser.hover(submenuTrigger);

				await vi.waitFor(() => {
					expect(page.getByTestId("submenu").element()).not.toBe(null);
				});

				const menu = page.getByTestId("menu").element();
				const submenuPositioner = page.getByTestId("submenu-positioner").element();

				expect(menu.style.pointerEvents).toBe("none");
				expect(submenuPositioner.style.pointerEvents).toBe("auto");
				expect(page.getByTestId("item-3").element().style.pointerEvents).toBe("");
			});

			it("should not close when submenu is hovered after root menu is hovered", async () => {
				await render(MenuRootCTestMenu, {
					variant,
					triggerProps: { openOnHover: true, delay: 0 },
					submenuTriggerProps: { delay: 0 },
				});

				const trigger = page.getByRole("button", { name: "Toggle" }).element();

				trigger.focus();
				await settle();

				await simulatedUser.hover(trigger);

				await vi.waitFor(() => {
					expect(page.getByTestId("menu").element()).not.toBe(null);
				});

				const menu = page.getByTestId("menu").element();

				await simulatedUser.hover(menu);

				const submenuTrigger = page.getByRole("menuitem", { name: "Item 4" }).element();

				await simulatedUser.hover(submenuTrigger);

				await vi.waitFor(() => {
					expect(page.getByTestId("menu").element()).not.toBe(null);
				});
				await vi.waitFor(() => {
					expect(page.getByTestId("submenu").element()).not.toBe(null);
				});

				const submenu = page.getByTestId("submenu").element();

				// Use fireEvent to bypass pointer-events checks during safe-polygon pointer events mutation
				dispatch(menu, "mousemove");
				dispatch(menu, "mouseleave");
				await simulatedUser.hover(submenu);

				await vi.waitFor(() => {
					expect(page.getByTestId("menu").element()).not.toBe(null);
				});
				await vi.waitFor(() => {
					expect(page.getByTestId("submenu").element()).not.toBe(null);
				});
			});

			it("keeps the parent submenu open after a third-level submenu closes due to sibling hover", async () => {
				await render(MenuRootCTestMenu, {
					variant: "contained",
					triggerProps: { openOnHover: true, delay: 0 },
					submenuTriggerProps: { delay: 0 },
				});

				const trigger = page.getByRole("button", { name: "Toggle" }).element();

				trigger.focus();
				await settle();

				await simulatedUser.hover(trigger);

				await vi.waitFor(() => {
					expect(page.getByTestId("menu").element()).not.toBe(null);
				});

				// Open first-level submenu
				const level1Trigger = page.getByRole("menuitem", { name: "Item 4" }).element();
				await simulatedUser.hover(level1Trigger);

				await vi.waitFor(() => {
					expect(page.getByTestId("submenu").element()).not.toBe(null);
				});

				// Open second-level submenu
				const level2Trigger = page.getByRole("menuitem", { name: "Item 4.3" }).element();
				await simulatedUser.hover(level2Trigger);

				await vi.waitFor(() => {
					expect(page.getByTestId("nested-submenu").element()).not.toBe(null);
				});

				// Hover a sibling item in the parent submenu to close the second-level submenu
				const parentSibling = page.getByRole("menuitem", { name: "Item 4.2" }).element();
				// Use fireEvent to bypass pointer-events checks during safe-polygon pointer events mutation
				dispatch(parentSibling, "mousemove");

				await vi.waitFor(() => {
					expect(page.getByTestId("nested-submenu").query()).toBe(null);
				});

				// Now unhover the parent submenu container; it should remain open
				const submenu1 = page.getByTestId("submenu").element();
				dispatch(submenu1, "mouseleave");

				// Parent submenu should still be open
				await vi.waitFor(() => {
					expect(page.getByTestId("submenu").element()).not.toBe(null);
				});
			});

			describe("modal behavior", () => {
				useFakeTime();

				it("reopens on hover after an impatient click closes via item press", async () => {
					await render(MenuRootCTestMenu, {
						variant,
						triggerProps: { openOnHover: true, delay: 100 },
					});

					const trigger = page.getByRole("button", { name: "Toggle" }).element();

					dispatch(trigger, "pointerenter", { pointerType: "mouse" });
					dispatch(trigger, "mouseenter");
					dispatch(trigger, "mousemove", { movementX: 10, movementY: 0 });

					await rest(100);
					await settle();

					expect(page.getByRole("menu").query()).not.toBe(null);

					await rest(PATIENT_CLICK_THRESHOLD - 1);
					dispatch(trigger, "click");

					await settle();

					dispatch(page.getByTestId("item-1").element(), "click");

					await settle();

					expect(page.getByRole("menu").query()).toBe(null);

					// Re-enter with mouse events only. A fresh pointerenter can be
					// missed after the click-driven close, but hover should still work.
					dispatch(trigger, "mouseenter");
					dispatch(trigger, "mousemove", { movementX: 10, movementY: 0 });

					await rest(100);
					await settle();

					expect(page.getByRole("menu").query()).not.toBe(null);
				});

				it("treats hover-opened menus as modal after a click", async () => {
					await render(MenuRootCHoverModal);

					const trigger = page.getByRole("button", { name: "Toggle" }).element();

					dispatch(trigger, "mouseenter");
					dispatch(trigger, "mousemove");

					await settle();
					expect(page.getByRole("menu").query()).not.toBe(null);

					const positioner = page.getByTestId("positioner").element();
					expect(positioner.previousElementSibling).toBe(null);

					await rest(PATIENT_CLICK_THRESHOLD - 1);
					dispatch(trigger, "click");

					await settle();
					expect(positioner.previousElementSibling).toHaveAttribute("role", "presentation");
				});
			});
		});
	});
});
