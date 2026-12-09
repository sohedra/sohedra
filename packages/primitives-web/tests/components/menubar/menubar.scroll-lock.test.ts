// Menubar scroll lock: a touch-opened menu locks scroll when it covers the viewport's width, kept
// mounted while closed or not, and not when it is narrower; handing off between touch-opened menus

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import MenubarMenus, { type MenuSpec } from "./fixtures/menubar-menus.svelte";

async function resetBrowserPointer() {
	await userEvent.unhover(document.body);
}

function pressWithTouch(element: Element) {
	dispatch(element, "pointerdown", { pointerType: "touch" });
	dispatch(element, "mousedown");
}

function isScrollLocked(doc: Document = document) {
	return (
		doc.documentElement.style.overflow === "hidden" ||
		doc.documentElement.hasAttribute("data-sohedra-scroll-locked") ||
		doc.body.style.overflow === "hidden"
	);
}

const fileMenu = (overrides: Partial<MenuSpec> = {}): MenuSpec => ({
	label: "File",
	triggerTestId: "file-trigger",
	menuTestId: "file-menu",
	items: [{ label: "Open" }],
	...overrides,
});

describe("Menubar", () => {
	beforeEach(async () => {
		await resetBrowserPointer();
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("scroll locking", () => {
		it.each([
			{ name: "unmounted while closed", keepMounted: false },
			{ name: "kept mounted while closed", keepMounted: true },
		])(
			"applies scroll lock when a touch-opened submenu $name covers the viewport width",
			async ({ keepMounted }) => {
				await render(MenubarMenus, {
					menubar: { modal: true, style: "display: flex" },
					menus: [
						fileMenu({
							positionerStyle: "width: calc(100vw - 10px)",
							keepMounted,
						}),
					],
				});

				pressWithTouch(page.getByTestId("file-trigger").element() as HTMLElement);

				const menu = await vi.waitFor(() => page.getByRole("menu").element());
				await vi.waitFor(() => {
					expect(isScrollLocked(menu.ownerDocument)).toBe(true);
				});
			},
		);

		it("does not apply scroll lock when a touch-opened submenu is narrower than the viewport", async () => {
			await render(MenubarMenus, {
				menubar: { modal: true, style: "display: flex" },
				menus: [fileMenu({ positionerStyle: "width: 240px" })],
			});

			pressWithTouch(page.getByTestId("file-trigger").element());

			const menu = await vi.waitFor(() => page.getByRole("menu").element());
			expect(isScrollLocked(menu.ownerDocument)).toBe(false);
		});

		it("updates scroll lock when handing off between top-level touch-opened menus", async () => {
			await render(MenubarMenus, {
				menubar: { modal: true, style: "display: flex" },
				menus: [
					fileMenu({ positionerStyle: "width: calc(100vw - 10px)" }),
					{
						label: "Edit",
						triggerTestId: "edit-trigger",
						menuTestId: "edit-menu",
						positionerStyle: "width: 240px",
						items: [{ label: "Copy" }],
					},
				],
			});

			const fileTrigger = page.getByTestId("file-trigger").element();
			const doc = fileTrigger.ownerDocument;

			pressWithTouch(fileTrigger);

			await vi.waitFor(() => page.getByTestId("file-menu").element());

			await vi.waitFor(() => {
				expect(isScrollLocked(doc)).toBe(true);
			});

			pressWithTouch(page.getByTestId("edit-trigger").element());

			await vi.waitFor(() => page.getByTestId("edit-menu").element());

			await vi.waitFor(() => {
				expect(page.getByTestId("file-menu").query()).toBe(null);
			});

			await vi.waitFor(() => {
				expect(isScrollLocked(doc)).toBe(false);
			});
		});
	});
});
