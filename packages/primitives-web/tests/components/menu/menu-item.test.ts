// Menu.Item: throws when rendered outside Menu.Root; calls the onClick handler when clicked; does
// not close the menu when onClick prevents Sohedra handler; allows onMouseDown to call
// preventSohedraHandler; closes the menu when the item is clicked by default; when; can be focused…

import type { SohedraEvent } from "@sohedra/primitives-core/foundation/kernel";
// Menu.Item: throws when rendered outside Menu.Root; calls the onClick handler when clicked; does
// not close the menu when onClick prevents Sohedra handler; allows onMouseDown to call
// preventSohedraHandler; prop: closeOnClick; disabled state…
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { Menu } from "#lib/components/menu/index.js";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import MenuItemsItemMenu from "./fixtures/menu-items-item-menu.svelte";

describe("Menu.Item", () => {
	it("throws when rendered outside Menu.Root", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(render(Menu.Item)).rejects.toThrow(
				"Sohedra: <Menu.Item> must be placed within <Menu.Root>.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	it("calls the onClick handler when clicked", async () => {
		const onClick = vi.fn();
		await render(MenuItemsItemMenu, {
			rootProps: { open: true },
			items: [{ text: "Item", props: { onclick: onClick, id: "item" } }],
		});

		const item = page.getByRole("menuitem").element();
		await userEvent.click(item);

		expect(onClick.mock.calls.length).toBe(1);
	});

	it("does not close the menu when onClick prevents Sohedra handler", async () => {
		const onClick = vi.fn((event: SohedraEvent<MouseEvent>) => event.preventSohedraHandler());
		await render(MenuItemsItemMenu, {
			withTrigger: true,
			items: [{ text: "Item", props: { onclick: onClick } }],
		});

		const trigger = page.getByRole("button", { name: "Open" }).element();
		await userEvent.click(trigger);
		await vi.waitFor(() => page.getByRole("menu").element());

		const item = page.getByRole("menuitem").element();
		await userEvent.click(item);

		expect(onClick.mock.calls.length).toBe(1);
		expect(page.getByRole("menu").query()).not.toBe(null);
	});

	it("allows onMouseDown to call preventSohedraHandler", async () => {
		await render(MenuItemsItemMenu, {
			rootProps: { open: true },
			items: [
				{
					text: "Item",
					props: {
						onmousedown: (event: SohedraEvent<MouseEvent>) => event.preventSohedraHandler(),
					},
				},
			],
		});

		const item = page.getByRole("menuitem").element();

		expect(() => dispatch(item, "mousedown")).not.toThrow();
	});

	describe("prop: closeOnClick", () => {
		it("closes the menu when the item is clicked by default", async () => {
			await render(MenuItemsItemMenu, {
				withTrigger: true,
				items: [{ text: "Item" }],
			});

			const trigger = page.getByRole("button", { name: "Open" }).element();
			await userEvent.click(trigger);
			await vi.waitFor(() => page.getByRole("menu").element());

			const item = page.getByRole("menuitem").element();
			await userEvent.click(item);

			expect(page.getByRole("menu").query()).toBe(null);
		});

		it("when `closeOnClick=false` does not close the menu when the item is clicked", async () => {
			await render(MenuItemsItemMenu, {
				withTrigger: true,
				items: [{ text: "Item", props: { closeOnClick: false } }],
			});

			const trigger = page.getByRole("button", { name: "Open" }).element();
			await userEvent.click(trigger);
			await vi.waitFor(() => page.getByRole("menu").element());

			const item = page.getByRole("menuitem").element();
			await userEvent.click(item);

			expect(page.getByRole("menu").query()).not.toBe(null);
		});
	});

	describe("disabled state", () => {
		it("can be focused but not interacted with when disabled", async () => {
			const handleClick = vi.fn();
			const handleKeyDown = vi.fn();
			const handleKeyUp = vi.fn();

			await render(MenuItemsItemMenu, {
				rootProps: { open: true },
				items: [
					{
						text: "Item",
						props: {
							disabled: true,
							onclick: handleClick,
							onkeydown: handleKeyDown,
							onkeyup: handleKeyUp,
						},
					},
				],
			});

			const item = page.getByRole("menuitem").element();
			item.focus();
			await settle();
			expect(item).toHaveFocus();

			dispatch(item, "keydown", { key: "Enter" });
			expect(handleKeyDown.mock.calls.length).toBe(0);
			expect(handleClick.mock.calls.length).toBe(0);

			dispatch(item, "keyup", { key: "Space" });
			expect(handleKeyUp.mock.calls.length).toBe(0);
			expect(handleClick.mock.calls.length).toBe(0);

			dispatch(item, "click");
			expect(handleKeyDown.mock.calls.length).toBe(0);
			expect(handleKeyUp.mock.calls.length).toBe(0);
			expect(handleClick.mock.calls.length).toBe(0);
		});

		it("skips a natively disabled item during keyboard navigation", async () => {
			await render(MenuItemsItemMenu, {
				rootProps: { open: true },
				items: [{ text: "1" }, { text: "2", nativeDisabled: true }, { text: "3" }],
			});

			const [firstItem, , lastItem] = page.getByRole("menuitem").elements() as [
				HTMLElement,
				HTMLElement,
				HTMLElement,
			];
			firstItem!.focus();
			await settle();

			await userEvent.keyboard("{ArrowDown}");
			await vi.waitFor(() => {
				expect(lastItem).toHaveFocus();
			});

			await userEvent.keyboard("{ArrowUp}");
			await vi.waitFor(() => {
				expect(firstItem).toHaveFocus();
			});
		});
	});
});
