// NavigationMenu.Root with other popups around and inside it: a dialog or popover in its content, a
// menu inside a popover or preview card, a nested menu with its own popup, an inline one, and a link
// that closes every level. The pointer's events run under fake time.
import { NAVIGATION_MENU_OPEN_DELAY as OPEN_DELAY } from "@sohedra/primitives-core/navigation-menu";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { rest, useFakeTime } from "../../kit/kit-time.js";
import NavigationMenuInPopup from "./fixtures/navigation-menu-in-popup.svelte";
import NavigationMenuInlineNested from "./fixtures/navigation-menu-inline-nested.svelte";
import NavigationMenuNested from "./fixtures/navigation-menu-nested.svelte";
import NavigationMenuVariants from "./fixtures/navigation-menu-variants.svelte";

describe("NavigationMenu.Root", () => {
	useFakeTime();

	async function hoverOpen(testId = "trigger-1") {
		const trigger = page.getByTestId(testId).element();
		dispatch(trigger, "mouseenter");
		dispatch(trigger, "mousemove");
		await rest(OPEN_DELAY);
		return trigger;
	}

	describe("nested popups", () => {
		it("keeps a hover-open menu open when pointerdown happens on a nested dialog trigger", async () => {
			await render(NavigationMenuVariants, { variant: "dialog" });
			const trigger = await hoverOpen();

			const popup = page.getByTestId("popup-1").element();
			const dialogTrigger = page.getByTestId("dialog-trigger").element();

			dispatch(dialogTrigger, "pointerdown", { pointerType: "mouse" });
			dispatch(popup, "mouseleave");

			await userEvent.click(dialogTrigger);

			expect(await vi.waitFor(() => page.getByTestId("dialog-popup").element())).not.toBe(null);
			expect(page.getByTestId("popup-1").query()).not.toBe(null);
			expect(trigger).toHaveAttribute("aria-expanded", "true");
		});

		it.each(["dialog", "popover"] as const)(
			"keeps the menu open when interacting with a nested %s",
			async (variant) => {
				await render(NavigationMenuVariants, { variant });
				const trigger = page.getByTestId("trigger-1").element();

				await userEvent.click(trigger);

				await vi.waitFor(() => {
					expect(page.getByTestId("popup-1").query()).not.toBe(null);
				});
				expect(trigger).toHaveAttribute("aria-expanded", "true");

				await userEvent.click(page.getByTestId(`${variant}-trigger`).element());

				expect(await vi.waitFor(() => page.getByTestId(`${variant}-popup`).element())).not.toBe(
					null,
				);

				await userEvent.click(page.getByTestId(`${variant}-button`).element());

				await vi.waitFor(() => {
					expect(page.getByTestId("popup-1").query()).not.toBe(null);
				});
				expect(trigger).toHaveAttribute("aria-expanded", "true");
			},
		);
	});

	describe("inside another popup", () => {
		it.each(["popover", "preview-card"] as const)(
			"renders a navigation landmark with working links inside a %s",
			async (container) => {
				const onLinkClick = vi.fn((event: MouseEvent) => event.preventDefault());
				await render(NavigationMenuInPopup, { container, onLinkClick });

				const nav = page.getByRole("navigation");
				await expect.element(nav).toBeInTheDocument();
				expect(nav.element().tagName).toBe("NAV");
				const link = nav.getByRole("link", { name: "Destination" });
				await expect.element(link).toHaveAttribute("href", "#destination");

				await userEvent.click(link);

				expect(onLinkClick).toHaveBeenCalledTimes(1);
			},
		);
	});

	describe("nested menus", () => {
		it("renders a nested menu as a div and keeps it open on hover", async () => {
			await render(NavigationMenuNested);
			const trigger1 = await hoverOpen();

			const popup1 = page.getByTestId("popup-1").element();
			expect(trigger1).toHaveAttribute("aria-expanded", "true");
			expect(page.elementLocator(popup1).getByTestId("nested-root").element().tagName).toBe("DIV");

			const nestedTrigger1 = page.elementLocator(popup1).getByTestId("nested-trigger-1").element();
			dispatch(nestedTrigger1, "mouseenter");
			dispatch(nestedTrigger1, "mousemove");
			await rest(OPEN_DELAY);

			const nestedPopup1 = page.getByTestId("nested-popup-1").element();
			expect(nestedTrigger1).toHaveAttribute("aria-expanded", "true");

			dispatch(nestedPopup1, "mouseenter");
			dispatch(nestedPopup1, "mousemove");
			await settle();

			expect(page.getByTestId("popup-1").query()).not.toBe(null);
			expect(page.getByTestId("nested-popup-1").query()).not.toBe(null);
			expect(trigger1).toHaveAttribute("aria-expanded", "true");
			expect(nestedTrigger1).toHaveAttribute("aria-expanded", "true");
		});

		it("handles inline nested menu without positioner/popup correctly", async () => {
			await render(NavigationMenuInlineNested);
			const trigger1 = await hoverOpen();

			const popup1 = page.getByTestId("popup-1").element();
			expect(trigger1).toHaveAttribute("aria-expanded", "true");

			const nestedTrigger1 = page.elementLocator(popup1).getByTestId("nested-trigger-1").element();
			dispatch(nestedTrigger1, "mouseenter");
			dispatch(nestedTrigger1, "mousemove");
			await rest(OPEN_DELAY);

			const nestedPopup1 = page.getByTestId("nested-popup-1").element();
			expect(nestedTrigger1).toHaveAttribute("aria-expanded", "true");

			dispatch(nestedPopup1, "mouseenter");
			dispatch(nestedPopup1, "mousemove");
			await settle();

			expect(page.getByTestId("popup-1").query()).not.toBe(null);
			expect(page.getByTestId("nested-popup-1").query()).not.toBe(null);
			expect(trigger1).toHaveAttribute("aria-expanded", "true");
			expect(nestedTrigger1).toHaveAttribute("aria-expanded", "true");

			const nestedTrigger2 = page.elementLocator(popup1).getByTestId("nested-trigger-2").element();
			dispatch(nestedTrigger2, "mouseenter");
			dispatch(nestedTrigger2, "mousemove");
			await rest(OPEN_DELAY);

			expect(page.getByTestId("nested-popup-2").element()).not.toBe(null);
			expect(nestedTrigger2).toHaveAttribute("aria-expanded", "true");
			expect(nestedTrigger1).toHaveAttribute("aria-expanded", "false");
		});

		it("keeps parent menu open when hovering inline nested triggers without defaultValue", async () => {
			await render(NavigationMenuInlineNested, { nestedDefaultValue: null });
			const trigger1 = await hoverOpen();

			const popup1 = page.getByTestId("popup-1").element();
			const nestedTrigger1 = page.elementLocator(popup1).getByTestId("nested-trigger-1").element();
			expect(nestedTrigger1).toHaveAttribute("aria-expanded", "false");

			dispatch(nestedTrigger1, "mouseenter");
			dispatch(nestedTrigger1, "mousemove");
			await rest(OPEN_DELAY);

			expect(page.getByTestId("popup-1").query()).not.toBe(null);
			expect(trigger1).toHaveAttribute("aria-expanded", "true");
			expect(page.getByTestId("nested-popup-1").element()).not.toBe(null);
			expect(nestedTrigger1).toHaveAttribute("aria-expanded", "true");

			const nestedTrigger2 = page.elementLocator(popup1).getByTestId("nested-trigger-2").element();
			dispatch(nestedTrigger2, "mouseenter");
			dispatch(nestedTrigger2, "mousemove");
			await rest(OPEN_DELAY);

			expect(page.getByTestId("popup-1").query()).not.toBe(null);
			expect(trigger1).toHaveAttribute("aria-expanded", "true");
			expect(page.getByTestId("nested-popup-2").element()).not.toBe(null);
			expect(nestedTrigger2).toHaveAttribute("aria-expanded", "true");
		});

		it("closes the parent menu after a nested submenu closes on delayed hover-out", async () => {
			const closeDelay = 200;

			await render(NavigationMenuNested, { closeDelay });
			const trigger1 = await hoverOpen();

			const popup1 = page.getByTestId("popup-1").element();
			const nestedTrigger1 = page.elementLocator(popup1).getByTestId("nested-trigger-1").element();
			const topLevelPositioner = page.getByTestId("top-level-positioner").element();

			dispatch(nestedTrigger1, "mouseenter");
			dispatch(nestedTrigger1, "mousemove");
			await rest(OPEN_DELAY);

			const nestedPositioner = page.getByTestId("nested-positioner").element();
			expect(page.getByTestId("nested-popup-1").element()).not.toBe(null);

			dispatch(nestedTrigger1, "mouseleave");
			dispatch(nestedPositioner, "mouseleave");
			dispatch(topLevelPositioner, "mouseleave");
			await rest(closeDelay);

			expect(page.getByTestId("nested-popup-1").query()).toBe(null);
			expect(page.getByTestId("popup-1").query()).toBe(null);
			expect(trigger1).toHaveAttribute("aria-expanded", "false");
		});

		it("closes the parent menu when a nested link with closeOnClick is clicked", async () => {
			await render(NavigationMenuNested, { closeOnClick: true });
			const trigger1 = page.getByTestId("trigger-1").element();

			await userEvent.click(trigger1);

			await vi.waitFor(() => {
				expect(page.getByTestId("popup-1").query()).not.toBe(null);
			});

			const popup1 = page.getByTestId("popup-1").element();
			const nestedTrigger1 = page.elementLocator(popup1).getByTestId("nested-trigger-1").element();

			dispatch(nestedTrigger1, "mouseenter");
			dispatch(nestedTrigger1, "mousemove");
			await rest(OPEN_DELAY);

			expect(page.getByTestId("nested-popup-1").query()).not.toBe(null);

			await userEvent.click(page.getByTestId("nested-link-1").element());

			await vi.waitFor(() => {
				expect(page.getByTestId("nested-popup-1").query()).toBe(null);
			});
			expect(page.getByTestId("popup-1").query()).toBe(null);
			expect(trigger1).toHaveAttribute("aria-expanded", "false");
		});

		it("calls onValueChange on the parent root when nested closeOnClick link is clicked", async () => {
			const onValueChange = vi.fn();
			await render(NavigationMenuNested, {
				closeOnClick: true,
				onValueChange,
			});
			const trigger1 = page.getByTestId("trigger-1").element();

			await userEvent.click(trigger1);

			await vi.waitFor(() => {
				expect(page.getByTestId("popup-1").query()).not.toBe(null);
			});

			const popup1 = page.getByTestId("popup-1").element();
			const nestedTrigger1 = page.elementLocator(popup1).getByTestId("nested-trigger-1").element();

			dispatch(nestedTrigger1, "mouseenter");
			dispatch(nestedTrigger1, "mousemove");
			await rest(OPEN_DELAY);

			await userEvent.click(page.getByTestId("nested-link-1").element());

			await vi.waitFor(() => {
				expect(onValueChange.mock.lastCall?.[0]).toBe(null);
			});
		});

		it("closes all levels when a deeply nested link with closeOnClick is clicked", async () => {
			await render(NavigationMenuVariants, { variant: "deep" });
			const trigger1 = page.getByTestId("trigger-1").element();

			await userEvent.click(trigger1);

			await vi.waitFor(() => {
				expect(page.getByTestId("content-1").query()).not.toBe(null);
			});

			expect(page.getByTestId("level2-content-1").query()).not.toBe(null);
			expect(page.getByTestId("level3-content-1").query()).not.toBe(null);

			await userEvent.click(page.getByTestId("level3-link-1").element());

			await vi.waitFor(() => {
				expect(page.getByTestId("level3-content-1").query()).toBe(null);
			});
			expect(page.getByTestId("level2-content-1").query()).toBe(null);
			expect(page.getByTestId("content-1").query()).toBe(null);
			expect(trigger1).toHaveAttribute("aria-expanded", "false");
		});
	});
});
