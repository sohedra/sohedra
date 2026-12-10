// Menubar open and close lifecycle: ends when an open menu unmounts and the next menu closes; ends
// when an arrow key closes it toward no other trigger

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { settle } from "../../kit/kit-frames.js";
import MenubarConditional from "./fixtures/menubar-conditional.svelte";
import MenubarMenus from "./fixtures/menubar-menus.svelte";

async function wait(ms: number) {
	await new Promise((resolve) => setTimeout(resolve, ms));
	await settle();
}

describe("<Menubar /> open state", () => {
	beforeEach(async () => {
		await userEvent.unhover(document.body);
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	it("ends when an open menu unmounts and the next menu closes", async () => {
		const view = await render(MenubarConditional);

		await userEvent.click(page.getByTestId("file-trigger").element());
		await vi.waitFor(() => page.getByTestId("file-menu").element());

		await view.rerender({ show: false });
		expect(page.getByTestId("file-menu").query()).toBe(null);

		await userEvent.click(page.getByTestId("edit-trigger").element());
		await vi.waitFor(() => page.getByTestId("edit-menu").element());
		await userEvent.keyboard("{Escape}");
		await vi.waitFor(() => {
			expect(page.getByTestId("edit-menu").query()).toBe(null);
		});

		expect(page.getByRole("menubar").element()).not.toHaveAttribute("data-has-submenu-open");
		await userEvent.hover(page.getByTestId("view-trigger").element());
		await wait(50);
		expect(page.getByTestId("view-menu").query()).toBe(null);
	});

	describe.each([
		{
			opened: "by a press",
			open: (file: HTMLElement | SVGElement) => userEvent.click(file),
		},
		{
			opened: "from the keyboard",
			open: async (file: HTMLElement | SVGElement) => {
				file.focus();
				await settle();
				await userEvent.keyboard("{ArrowDown}");
			},
		},
	])("a menu opened $opened", ({ open }) => {
		it("ends when an arrow key closes it toward no other trigger", async () => {
			await render(MenubarMenus, {
				menubar: { loopFocus: false, style: "display: flex" },
				menus: [
					{
						label: "File",
						triggerTestId: "file-trigger",
						menuTestId: "file-menu",
						items: [{ label: "New" }],
					},
					{
						label: "Edit",
						triggerTestId: "edit-trigger",
						menuTestId: "edit-menu",
						items: [{ label: "Copy" }],
					},
				],
			});
			const file = page.getByTestId("file-trigger").element();

			await open(file);
			await vi.waitFor(() => page.getByTestId("file-menu").element());
			await vi.waitFor(() => {
				expect(page.getByRole("menubar").element()).toHaveAttribute("data-has-submenu-open");
			});

			await vi.waitFor(() => {
				expect(page.getByTestId("file-menu").element()).toContainElement(
					document.activeElement as HTMLElement,
				);
			});

			// The first trigger of a menubar that doesn't loop: the menubar can't move left.
			await userEvent.keyboard("{ArrowLeft}");
			await vi.waitFor(() => {
				expect(page.getByTestId("file-menu").query()).toBe(null);
			});
			await vi.waitFor(() => {
				expect(page.getByRole("menubar").element()).not.toHaveAttribute("data-has-submenu-open");
			});

			await userEvent.hover(page.getByTestId("edit-trigger").element());
			await wait(50);
			expect(page.getByTestId("edit-menu").query()).toBe(null);
		});
	});
});
