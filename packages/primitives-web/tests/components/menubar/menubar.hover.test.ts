// Menubar hover: should not open submenus on hover when no submenu is already open; should open
// submenus on hover when another submenu is already open; should open nested submenus on hover when
// parent menu is open; should open another menu on hover when a nested submenu is open; correctly…

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { settle } from "../../kit/kit-frames.js";
import MenubarDemo from "./fixtures/menubar-demo.svelte";

async function resetBrowserPointer() {
	await userEvent.unhover(document.body);
}

async function wait(ms: number) {
	await new Promise((resolve) => setTimeout(resolve, ms));
	await settle();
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

		describe("hover behavior", () => {
			it("should not open submenus on hover when no submenu is already open", async () => {
				await renderMenubar();

				await userEvent.hover(page.getByTestId("file-trigger").element());

				// The file menu should not be open because no submenu is already open
				expect(page.getByTestId("file-menu").query()).toBe(null);
			});

			it("should open submenus on hover when another submenu is already open", async () => {
				await renderMenubar();

				// First click to open the file menu
				await userEvent.click(page.getByTestId("file-trigger").element());

				await vi.waitFor(() => page.getByTestId("file-menu").element());
				await vi.waitFor(() => {
					expect(page.getByRole("menubar").element()).toHaveAttribute("data-has-submenu-open");
				});

				// Now hover over the edit trigger, it should open because a submenu is already open
				await userEvent.hover(page.getByTestId("edit-trigger").element());

				await vi.waitFor(() => {
					expect(page.getByTestId("edit-menu").query()).not.toBe(null);
				});

				// The file menu should now be closed
				expect(page.getByTestId("file-menu").query()).toBe(null);

				// Continue hovering to the view trigger
				await userEvent.hover(page.getByTestId("view-trigger").element());

				await vi.waitFor(() => {
					expect(page.getByTestId("view-menu").query()).not.toBe(null);
				});

				// The edit menu should now be closed
				expect(page.getByTestId("edit-menu").query()).toBe(null);
			});

			it("should open nested submenus on hover when parent menu is open", async () => {
				await renderMenubar();

				await userEvent.click(page.getByTestId("file-trigger").element());

				await vi.waitFor(() => {
					expect(page.getByTestId("file-menu").element()).not.toBe(null);
				});
				await vi.waitFor(() => {
					expect(page.getByRole("menubar").element()).toHaveAttribute("data-has-submenu-open");
				});

				await wait(50);

				// Now hover over the share submenu trigger
				await userEvent.hover(await vi.waitFor(() => page.getByTestId("share-trigger").element()));

				// The share submenu should open
				await vi.waitFor(() => {
					expect(page.getByTestId("share-menu").query()).not.toBe(null);
				});
			});

			it("should open another menu on hover when a nested submenu is open", async () => {
				await renderMenubar();

				await userEvent.click(page.getByTestId("file-trigger").element());

				await vi.waitFor(() => {
					expect(page.getByTestId("file-menu").element()).not.toBe(null);
				});
				await vi.waitFor(() => {
					expect(page.getByRole("menubar").element()).toHaveAttribute("data-has-submenu-open");
				});

				await userEvent.hover(await vi.waitFor(() => page.getByTestId("share-trigger").element()));

				await vi.waitFor(() => {
					expect(page.getByTestId("share-menu").query()).not.toBe(null);
				});

				// Hover over the first item in the share submenu
				await userEvent.hover(page.getByTestId("share-item-1").element());

				// Now hover over the edit menubar trigger
				await userEvent.hover(page.getByTestId("edit-trigger").element());

				await vi.waitFor(() => {
					expect(page.getByTestId("edit-menu").query()).not.toBe(null);
				});

				expect(page.getByTestId("file-menu").query()).toBe(null);
				expect(page.getByTestId("share-menu").query()).toBe(null);
			});
		});

		it("correctly opens new menu on hover after clicking on its trigger and entering from hover", async () => {
			await renderMenubar();

			const fileTrigger = page.getByTestId("file-trigger").element();
			const editTrigger = page.getByTestId("edit-trigger").element();
			await userEvent.click(fileTrigger);

			await vi.waitFor(() => {
				expect(page.getByTestId("file-menu").query()).not.toBe(null);
			});
			await vi.waitFor(() => {
				expect(page.getByRole("menubar").element()).toHaveAttribute("data-has-submenu-open");
			});

			await userEvent.hover(editTrigger);

			await vi.waitFor(() => {
				expect(page.getByTestId("edit-menu").query()).not.toBe(null);
			});

			await userEvent.click(editTrigger);

			await vi.waitFor(() => {
				expect(page.getByTestId("edit-menu").query()).toBe(null);
			});
			await vi.waitFor(() => {
				expect(page.getByRole("menubar").element()).not.toHaveAttribute("data-has-submenu-open");
			});

			await userEvent.click(fileTrigger);

			await vi.waitFor(() => {
				expect(page.getByTestId("file-menu").query()).not.toBe(null);
			});
			await vi.waitFor(() => {
				expect(page.getByRole("menubar").element()).toHaveAttribute("data-has-submenu-open");
			});

			await userEvent.hover(editTrigger);

			await vi.waitFor(() => {
				expect(page.getByTestId("edit-menu").query()).not.toBe(null);
			});
		});
	});
});
