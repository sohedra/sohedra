// Menu.CheckboxItem: state management; prop: closeOnClick; prop: focusableWhenDisabled

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type { MenuCheckboxItemChangeEventDetails } from "#lib/components/menu/menu-types.js";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import MenuItemsCheckboxMenu from "./fixtures/menu-items-checkbox-menu.svelte";

describe("Menu.CheckboxItem", () => {
	describe("state management", () => {
		it.each([
			{ checked: true, ariaChecked: "true", dataState: "checked" },
			{ checked: false, ariaChecked: "false", dataState: "unchecked" },
		])(
			"adds the state and ARIA attributes when checked=$checked",
			async ({ checked, ariaChecked, dataState }) => {
				await render(MenuItemsCheckboxMenu, {
					withTrigger: true,
					items: [{ text: "Item", props: { checked } }],
				});

				const trigger = page.getByRole("button", { name: "Open" }).element();
				await userEvent.click(trigger);
				await vi.waitFor(() => page.getByRole("menu").element());

				const item = page.getByRole("menuitemcheckbox").element();
				expect(item).toHaveAttribute("aria-checked", ariaChecked);
				expect(item).toHaveAttribute(`data-${dataState}`, "");
			},
		);

		it("toggles the checked state when clicked", async () => {
			await render(MenuItemsCheckboxMenu, {
				withTrigger: true,
				items: [{ text: "Item" }],
			});

			const trigger = page.getByRole("button", { name: "Open" }).element();
			await userEvent.click(trigger);
			await vi.waitFor(() => page.getByRole("menu").element());

			const item = page.getByRole("menuitemcheckbox").element();
			await userEvent.click(item);

			expect(item).toHaveAttribute("aria-checked", "true");
			expect(item).toHaveAttribute("data-checked", "");

			await userEvent.click(item);

			expect(item).toHaveAttribute("aria-checked", "false");
			expect(item).toHaveAttribute("data-unchecked", "");
		});

		it("toggles the checked state when Space is pressed", async () => {
			await render(MenuItemsCheckboxMenu, {
				withTrigger: true,
				items: [{ text: "Item" }],
			});

			const trigger = page.getByRole("button", { name: "Open" }).element();
			trigger.focus();
			await settle();
			await userEvent.keyboard("[ArrowDown]");
			const item = await vi.waitFor(() => page.getByRole("menuitemcheckbox").element());

			await vi.waitFor(() => {
				expect(item).toHaveFocus();
			});

			await userEvent.keyboard("[Space]");
			expect(item).toHaveAttribute("data-checked", "");

			await userEvent.keyboard("[Space]");
			expect(item).toHaveAttribute("data-unchecked", "");
		});

		it("toggles with Space after closing during typeahead and reopening", async () => {
			await render(MenuItemsCheckboxMenu, {
				withTrigger: true,
				items: [{ text: "Settings" }],
			});

			const trigger = page.getByRole("button", { name: "Open" }).element();
			trigger.focus();
			await settle();
			await userEvent.keyboard("[Enter]");
			await vi.waitFor(() => {
				expect(page.getByRole("menuitemcheckbox").element()).toHaveFocus();
			});

			await userEvent.keyboard("s[Escape]");
			await vi.waitFor(() => {
				expect(trigger).toHaveFocus();
			});

			await userEvent.keyboard("[Enter]");
			const item = await vi.waitFor(() => page.getByRole("menuitemcheckbox").element());
			await vi.waitFor(() => {
				expect(item).toHaveFocus();
			});
			expect(item).toHaveAttribute("aria-checked", "false");

			await userEvent.keyboard("[Space]");
			expect(item).toHaveAttribute("aria-checked", "true");
		});

		it("does not toggle when Space is pressed during an active typeahead session", async () => {
			const onCheckedChange = vi.fn();
			await render(MenuItemsCheckboxMenu, {
				rootProps: { open: true },
				items: [
					{ text: "Item One", props: { onCheckedChange } },
					{ text: "Item Two", props: { onCheckedChange } },
				],
			});

			const [itemOne, itemTwo] = page.getByRole("menuitemcheckbox").elements() as [
				HTMLElement,
				HTMLElement,
			];

			itemOne!.focus();
			await settle();

			await userEvent.keyboard("Item T");

			await vi.waitFor(() => {
				expect(itemTwo).toHaveFocus();
			});

			await userEvent.keyboard("[Space]");
			await userEvent.keyboard("[Space]");

			expect(onCheckedChange.mock.calls.length > 0).toBe(false);
			expect(itemTwo).toHaveAttribute("aria-checked", "false");
		});

		it("toggles the checked state when Enter is pressed", async () => {
			await render(MenuItemsCheckboxMenu, {
				withTrigger: true,
				items: [{ text: "Item" }],
			});

			const trigger = page.getByRole("button", { name: "Open" }).element();
			trigger.focus();
			await settle();

			await userEvent.keyboard("[ArrowDown]");
			const item = await vi.waitFor(() => page.getByRole("menuitemcheckbox").element());

			await vi.waitFor(() => {
				expect(item).toHaveFocus();
			});

			await userEvent.keyboard("[Enter]");
			expect(item).toHaveAttribute("data-checked", "");
		});

		it("calls `onCheckedChange` when the item is clicked", async () => {
			const onCheckedChange = vi.fn();
			await render(MenuItemsCheckboxMenu, {
				withTrigger: true,
				items: [{ text: "Item", props: { onCheckedChange } }],
			});

			const trigger = page.getByRole("button", { name: "Open" }).element();
			await userEvent.click(trigger);
			await vi.waitFor(() => page.getByRole("menu").element());

			const item = page.getByRole("menuitemcheckbox").element();
			await userEvent.click(item);

			expect(onCheckedChange.mock.calls.length).toBe(1);
			expect(onCheckedChange.mock.lastCall?.[0]).toBe(true);

			await userEvent.click(item);

			expect(onCheckedChange.mock.calls.length).toBe(2);
			expect(onCheckedChange.mock.lastCall?.[0]).toBe(false);
		});

		it("does not toggle when `onCheckedChange` cancels the event", async () => {
			await render(MenuItemsCheckboxMenu, {
				withTrigger: true,
				items: [
					{
						text: "Item",
						props: {
							onCheckedChange: (_: boolean, eventDetails: MenuCheckboxItemChangeEventDetails) => {
								eventDetails.cancel();
							},
						},
					},
				],
			});

			const trigger = page.getByRole("button", { name: "Open" }).element();
			await userEvent.click(trigger);
			await vi.waitFor(() => page.getByRole("menu").element());

			const item = page.getByRole("menuitemcheckbox").element();
			await userEvent.click(item);

			expect(item).toHaveAttribute("aria-checked", "false");
			expect(item).not.toHaveAttribute("data-checked");
		});

		it("keeps the state when closed and reopened", async () => {
			await render(MenuItemsCheckboxMenu, {
				rootProps: { modal: false },
				withTrigger: true,
				keepMounted: true,
				items: [{ text: "Item" }],
			});

			const trigger = page.getByRole("button", { name: "Open" }).element();
			trigger.focus();
			await settle();

			await userEvent.keyboard("{Enter}");

			const item = page.getByRole("menuitemcheckbox").element();
			await userEvent.click(item);

			await userEvent.keyboard("{Enter}");
			await userEvent.keyboard("{Enter}");

			const itemAfterReopen = page.getByRole("menuitemcheckbox").element();
			expect(itemAfterReopen).toHaveAttribute("aria-checked", "true");
			expect(itemAfterReopen).toHaveAttribute("data-checked");
		});
	});

	describe("prop: closeOnClick", () => {
		it("when `closeOnClick=true`, closes the menu when the item is clicked", async () => {
			await render(MenuItemsCheckboxMenu, {
				withTrigger: true,
				items: [{ text: "Item", props: { closeOnClick: true } }],
			});

			const trigger = page.getByRole("button", { name: "Open" }).element();
			await userEvent.click(trigger);
			await vi.waitFor(() => page.getByRole("menu").element());

			const item = page.getByRole("menuitemcheckbox").element();
			await userEvent.click(item);

			expect(page.getByRole("menu").query()).toBe(null);
		});

		it("does not close the menu when the item is clicked by default", async () => {
			await render(MenuItemsCheckboxMenu, {
				withTrigger: true,
				items: [{ text: "Item" }],
			});

			const trigger = page.getByRole("button", { name: "Open" }).element();
			await userEvent.click(trigger);
			await vi.waitFor(() => page.getByRole("menu").element());

			const item = page.getByRole("menuitemcheckbox").element();
			await userEvent.click(item);

			expect(page.getByRole("menu").query()).not.toBe(null);
		});
	});

	describe("prop: focusableWhenDisabled", () => {
		it("can be focused but not interacted with when disabled", async () => {
			const handleCheckedChange = vi.fn();
			const handleClick = vi.fn();
			const handleKeyDown = vi.fn();
			const handleKeyUp = vi.fn();

			await render(MenuItemsCheckboxMenu, {
				rootProps: { open: true },
				items: [
					{
						text: "Item",
						props: {
							disabled: true,
							onCheckedChange: handleCheckedChange,
							onclick: handleClick,
							onkeydown: handleKeyDown,
							onkeyup: handleKeyUp,
						},
					},
				],
			});

			const item = page.getByRole("menuitemcheckbox").element();
			item.focus();
			await settle();
			expect(item).toHaveFocus();

			dispatch(item, "keydown", { key: "Enter" });
			expect(handleKeyDown.mock.calls.length).toBe(0);
			expect(handleClick.mock.calls.length).toBe(0);
			expect(handleCheckedChange.mock.calls.length).toBe(0);

			dispatch(item, "keyup", { key: "Space" });
			expect(handleKeyUp.mock.calls.length).toBe(0);
			expect(handleClick.mock.calls.length).toBe(0);
			expect(handleCheckedChange.mock.calls.length).toBe(0);

			dispatch(item, "click");
			expect(handleKeyDown.mock.calls.length).toBe(0);
			expect(handleKeyUp.mock.calls.length).toBe(0);
			expect(handleClick.mock.calls.length).toBe(0);
			expect(handleCheckedChange.mock.calls.length).toBe(0);
		});
	});
});
