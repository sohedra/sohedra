// NavigationMenu.Root and focus: where it returns on close, what a press outside leaves, and Tab and
// Shift+Tab through the trigger, its content and the focus guards.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { focusVisibly } from "../../kit/kit-keyboard.js";
import NavigationMenuDemo from "./fixtures/navigation-menu-demo.svelte";
import NavigationMenuVariants from "./fixtures/navigation-menu-variants.svelte";

describe("NavigationMenu.Root", () => {
	describe("returning focus", () => {
		it("returns focus to trigger when closing menu", async () => {
			await render(NavigationMenuDemo, { outsideButtons: true });

			const trigger = page.getByTestId("trigger-1").element();

			await userEvent.click(trigger);
			await settle();

			expect(page.getByTestId("popup-1").query()).not.toBe(null);

			const link = page.getByRole("link", { name: "Link 1" }).element();
			focusVisibly(link);
			await settle();
			expect(link).toHaveFocus();

			await userEvent.keyboard("{Escape}");

			await vi.waitFor(() => {
				expect(page.getByTestId("popup-1").query()).toBe(null);
			});
			expect(trigger).toHaveFocus();
		});

		it("respects focus outside when clicking menu", async () => {
			await render(NavigationMenuDemo, { outsideButtons: true });

			const trigger = page.getByTestId("trigger-1").element();
			const last = page.getByTestId("last").element();

			await userEvent.click(trigger);
			await settle();

			expect(page.getByTestId("popup-1").query()).not.toBe(null);
			expect(trigger).toHaveFocus();

			await userEvent.click(page.getByTestId("last").element());
			await settle();

			expect(page.getByTestId("popup-1").query()).toBe(null);
			expect(last).toHaveFocus();
		});

		it("does not restore focus to the trigger when focus moves outside", async () => {
			await render(NavigationMenuDemo, { outsideButtons: true });

			const trigger = page.getByTestId("trigger-1").element();
			const last = page.getByTestId("last").element();

			focusVisibly(trigger);
			await settle();

			await userEvent.click(trigger);
			await userEvent.tab();
			await userEvent.tab();
			await userEvent.tab();
			await userEvent.tab();

			await vi.waitFor(() => {
				expect(page.getByTestId("popup-1").query()).toBe(null);
			});
			expect(last).toHaveFocus();
			expect(trigger).not.toHaveFocus();
		});
	});

	describe("tabbing", () => {
		it("moves focus through the menu correctly", async () => {
			await render(NavigationMenuDemo, { outsideButtons: true });
			const trigger1 = page.getByTestId("trigger-1").element();

			focusVisibly(trigger1);
			await settle();

			dispatch(trigger1, "click");
			await settle();

			expect(page.getByTestId("popup-1").element()).not.toBe(null);
			expect(trigger1).toHaveFocus();

			await userEvent.tab();
			expect(page.getByText("Link 1", { exact: true }).element()).toHaveFocus();

			await userEvent.tab();
			expect(page.getByText("Link 2", { exact: true }).element()).toHaveFocus();

			await userEvent.tab();
			expect(page.getByTestId("trigger-2").element()).toHaveFocus();

			dispatch(page.getByTestId("trigger-2"), "click");
			await settle();

			expect(page.getByTestId("popup-2").element()).not.toBe(null);

			await userEvent.tab();
			expect(page.getByText("Link 3", { exact: true }).element()).toHaveFocus();

			await userEvent.tab();
			expect(page.getByText("Link 4", { exact: true }).element()).toHaveFocus();

			await userEvent.tab({ shift: true });
			await userEvent.tab({ shift: true });
			await userEvent.tab({ shift: true });

			expect(trigger1).toHaveFocus();
		});

		it("closes the menu when tabbing forward out", async () => {
			await render(NavigationMenuDemo, { outsideButtons: true });
			const trigger = page.getByTestId("trigger-1").element();

			focusVisibly(trigger);
			await settle();
			dispatch(trigger, "click");
			await settle();

			expect(page.getByTestId("popup-1").element()).not.toBe(null);
			expect(trigger).toHaveFocus();

			await userEvent.tab(); // Link 1
			await userEvent.tab(); // Link 2
			await userEvent.tab(); // trigger 2
			await userEvent.tab(); // last

			expect(page.getByTestId("popup-1").query()).toBe(null);
		});

		it("closes after tabbing out of arbitrary tabbable content", async () => {
			await render(NavigationMenuVariants, { variant: "action" });

			const trigger = page.getByText("Trigger", { exact: true }).element();
			focusVisibly(trigger);
			await settle();
			dispatch(trigger, "click");
			await settle();

			await userEvent.tab();
			expect(page.getByText("Action", { exact: true }).element()).toHaveFocus();

			await userEvent.tab();
			expect(page.getByText("After menu", { exact: true }).element()).toHaveFocus();
			expect(page.getByTestId("popup").query()).toBe(null);
			expect(trigger).toHaveAttribute("aria-expanded", "false");
		});

		it("returns focus to the trigger when no viewport focus guard is rendered", async () => {
			await render(NavigationMenuVariants, { variant: "no-viewport" });

			const trigger = page.getByText("Trigger", { exact: true }).element();
			focusVisibly(trigger);
			await settle();
			dispatch(trigger, "click");
			await settle();

			const guards = trigger.parentElement?.querySelectorAll("[data-sohedra-focus-guard]");
			const afterTriggerGuard = guards?.[1] as HTMLElement;
			focusVisibly(afterTriggerGuard);
			await settle();

			expect(trigger).toHaveFocus();
			expect(trigger).toHaveAttribute("aria-expanded", "true");
		});

		it("returns to the last submenu item when shift+tabbing after tabbing out of it", async () => {
			await render(NavigationMenuDemo, { outsideButtons: true });
			const trigger = page.getByTestId("trigger-1").element();

			focusVisibly(trigger);
			await settle();
			dispatch(trigger, "click");
			await settle();

			expect(page.getByTestId("popup-1").element()).not.toBe(null);
			expect(trigger).toHaveFocus();

			await userEvent.tab();
			expect(page.getByText("Link 1", { exact: true }).element()).toHaveFocus();

			await userEvent.tab();
			expect(page.getByText("Link 2", { exact: true }).element()).toHaveFocus();

			await userEvent.tab();
			expect(page.getByTestId("trigger-2").element()).toHaveFocus();

			await userEvent.tab({ shift: true });
			expect(page.getByText("Link 2", { exact: true }).element()).toHaveFocus();
		});

		it("closes the menu when tabbing back out", async () => {
			await render(NavigationMenuDemo, { outsideButtons: true });
			const trigger = page.getByTestId("trigger-1").element();

			focusVisibly(trigger);
			await settle();
			dispatch(trigger, "click");
			await settle();

			expect(page.getByTestId("popup-1").element()).not.toBe(null);
			expect(trigger).toHaveFocus();

			await userEvent.tab();
			expect(page.getByText("Link 1", { exact: true }).element()).toHaveFocus();

			await userEvent.tab({ shift: true }); // trigger 1
			await userEvent.tab({ shift: true }); // first

			expect(page.getByTestId("popup-1").query()).toBe(null);
		});
	});
});
