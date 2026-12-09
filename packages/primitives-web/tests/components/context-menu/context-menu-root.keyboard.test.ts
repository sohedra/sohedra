// ContextMenu.Root keyboard: the horizontal arrow key that closes a submenu leaves a top-level
// context menu open, and inside a submenu closes only the submenu, in either text direction.

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import ContextMenuDirection from "./fixtures/context-menu-direction.svelte";

/** Opens the context menu at (20, 20) on its surface, as a right click does. */
async function openAtPointer() {
	dispatch(page.getByText("Surface"), "contextmenu", {
		clientX: 20,
		clientY: 20,
		button: 2,
	});
	await expect
		.poll(() => page.getByRole("menu").query()?.contains(document.activeElement))
		.toBe(true);
}

describe("ContextMenu.Root", () => {
	describe.each([
		{ direction: "ltr", openKey: "ArrowRight", closeKey: "ArrowLeft" },
		{ direction: "rtl", openKey: "ArrowLeft", closeKey: "ArrowRight" },
	] as const)("horizontal arrow keys ($direction)", ({ direction, openKey, closeKey }) => {
		it(`stays open when ${closeKey} is pressed on a top-level item`, async () => {
			const onOpenChange = vi.fn();
			await render(ContextMenuDirection, { direction, onOpenChange });
			await openAtPointer();

			await userEvent.keyboard("{ArrowDown}");
			const item = page.getByRole("menuitem", { name: "Item 1" });
			await expect.element(item).toHaveFocus();

			await userEvent.keyboard(`{${closeKey}}`);
			await settle();

			expect(onOpenChange).not.toHaveBeenCalledWith(false, expect.anything());
			await expect.element(page.getByRole("menu")).toBeInTheDocument();
			await expect.element(item).toHaveFocus();
		});

		it(`closes only the submenu when ${closeKey} is pressed inside it`, async () => {
			const onOpenChange = vi.fn();
			await render(ContextMenuDirection, {
				direction,
				submenu: true,
				onOpenChange,
			});
			await openAtPointer();

			await userEvent.keyboard("{End}");
			const submenuTrigger = page.getByRole("menuitem", { name: "More" });
			await expect.element(submenuTrigger).toHaveFocus();

			await userEvent.keyboard(`{${openKey}}`);
			await expect.element(page.getByRole("menuitem", { name: "Nested item" })).toHaveFocus();

			await userEvent.keyboard(`{${closeKey}}`);
			await expect
				.element(page.getByRole("menuitem", { name: "Nested item" }))
				.not.toBeInTheDocument();

			expect(onOpenChange).not.toHaveBeenCalledWith(false, expect.anything());
			expect(page.getByRole("menu").elements()).toHaveLength(1);
			await expect.element(submenuTrigger).toHaveFocus();
		});
	});
});
