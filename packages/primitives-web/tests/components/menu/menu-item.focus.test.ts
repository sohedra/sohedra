// Menu item focus: focus an item's click moves, drag releases, a native press; and focus back to the
// menu trigger from a dialog or an alert dialog an item opened, through nested popovers too.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch, screenReaderPress } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import MenuAlertDialogFromItem from "./fixtures/menu-alert-dialog-from-item.svelte";
import MenuDialogFromItem from "./fixtures/menu-dialog-from-item.svelte";
import MenuItemFocusMenu from "./fixtures/menu-item-focus-menu.svelte";

function wait(ms: number) {
	return new Promise((resolve) => {
		setTimeout(resolve, ms);
	});
}

describe("Menu item focus on click", () => {
	beforeEach(async () => {
		await userEvent.unhover(document.body);
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	afterEach(async () => {
		await userEvent.unhover(document.body);
	});

	it.each([{ press: "mouse" }, { press: "Enter" }])(
		"preserves focus moved by onclick after $press activation",
		async ({ press }) => {
			await render(MenuItemFocusMenu, {
				editor: true,
				popup: { finalFocus: false },
				items: [
					{
						text: "Focus editor",
						props: {
							onclick: () => page.getByRole("textbox").element().focus(),
						},
					},
				],
			});

			await userEvent.click(page.getByRole("button", { name: "Toggle" }).element());
			const item = await vi.waitFor(() => page.getByRole("menuitem").element());
			expect(page.getByRole("textbox").element()).not.toHaveFocus();

			if (press === "Enter") {
				item.focus();
				await settle();
				await userEvent.keyboard("{Enter}");
			} else {
				await userEvent.click(item);
			}

			await vi.waitFor(() => expect(page.getByRole("menuitem").query()).toBe(null));
			expect(page.getByRole("textbox").element()).toHaveFocus();
		},
	);

	it("continues arrow navigation from a checkbox item selected by drag release", async () => {
		await render(MenuItemFocusMenu, {
			items: [{ text: "One" }, { kind: "checkbox", text: "Two" }, { text: "Three" }],
		});

		dispatch(page.getByRole("button", { name: "Toggle" }).element(), "mousedown");

		const firstItem = await vi.waitFor(() => page.getByRole("menuitem", { name: "One" }).element());
		const checkboxItem = page.getByRole("menuitemcheckbox", { name: "Two" }).element();
		const thirdItem = page.getByRole("menuitem", { name: "Three" }).element();
		await vi.waitFor(() => {
			expect(firstItem).toHaveFocus();
		});

		await wait(200);

		dispatch(checkboxItem, "mouseup");

		await vi.waitFor(() => {
			expect(checkboxItem).toHaveAttribute("aria-checked", "true");
		});
		expect(checkboxItem).toHaveFocus();
		expect(page.getByRole("menu").element()).toBeInTheDocument();

		await userEvent.keyboard("{ArrowDown}");
		await vi.waitFor(() => {
			expect(thirdItem).toHaveFocus();
		});
	});

	it("focuses a disabled item on drag release without activating it", async () => {
		const onClick = vi.fn();
		await render(MenuItemFocusMenu, {
			root: { highlightItemOnHover: false },
			items: [{ text: "One" }, { text: "Two", props: { disabled: true, onclick: onClick } }],
		});

		dispatch(page.getByRole("button", { name: "Toggle" }).element(), "mousedown");

		const firstItem = await vi.waitFor(() => page.getByRole("menuitem", { name: "One" }).element());
		const disabledItem = page.getByRole("menuitem", { name: "Two" }).element();
		await vi.waitFor(() => {
			expect(firstItem).toHaveFocus();
		});

		await wait(200);
		dispatch(disabledItem, "mouseup");
		await settle();

		expect(disabledItem).toHaveFocus();
		expect(onClick).not.toHaveBeenCalled();
		expect(page.getByRole("menu").element()).toBeInTheDocument();
	});

	it("keeps input focus after selecting an item by drag release", async () => {
		await render(MenuItemFocusMenu, {
			filter: true,
			root: { highlightItemOnHover: false },
			items: [{ text: "One" }, { kind: "checkbox", text: "Two" }],
		});

		dispatch(page.getByRole("button", { name: "Toggle" }).element(), "mousedown");

		const input = await vi.waitFor(() =>
			page.getByRole("searchbox", { name: "Filter actions" }).element(),
		);
		const checkbox = page.getByRole("menuitemcheckbox", { name: "Two" }).element();
		await vi.waitFor(() => {
			expect(input).toHaveFocus();
		});

		await wait(200);
		dispatch(checkbox, "mouseup");

		await vi.waitFor(() => {
			expect(checkbox).toHaveAttribute("aria-checked", "true");
		});
		expect(input).toHaveFocus();
	});

	it.each([
		{ name: "default", nativeButton: false },
		{ name: "native button", nativeButton: true },
	])(
		"native press focuses a $name item before mouseup and click without hover focus",
		async ({ nativeButton }) => {
			// Testing Library's `user.click` calls `focus()` itself, so it can't verify browser focus.
			let focusedAtMouseUp: Element | null = null;
			let focusedAtClick: Element | null = null;
			await render(MenuItemFocusMenu, {
				trigger: false,
				root: { open: true, highlightItemOnHover: false },
				startInput: true,
				items: [
					{
						text: "Item",
						nativeButton,
						props: {
							closeOnClick: false,
							onmouseup: (event: MouseEvent) => {
								focusedAtMouseUp = (event.currentTarget as Element).ownerDocument.activeElement;
							},
							onclick: (event: MouseEvent) => {
								focusedAtClick = (event.currentTarget as Element).ownerDocument.activeElement;
							},
						},
					},
				],
			});

			const input = page.getByRole("textbox", { name: "Start" }).element();
			const item = page.getByRole("menuitem", { name: "Item" }).element();
			await userEvent.click(input);
			expect(input).toHaveFocus();

			await userEvent.click(item);

			expect(focusedAtMouseUp).toBe(item);
			expect(focusedAtClick).toBe(item);
		},
	);
});

describe("Menu.Item opening a dialog", () => {
	beforeEach(async () => {
		await userEvent.unhover(document.body);
	});

	/** Opens the menu, then the dialog from its item; the menu closes. */
	async function openDialog(props: Record<string, unknown> = {}) {
		await render(MenuDialogFromItem, props);
		const menuTrigger = page.getByRole("button", { name: "Open menu" });
		await userEvent.click(menuTrigger);
		await userEvent.click(page.getByRole("menuitem", { name: "Open dialog" }));
		// The first: a hover popover in the dialog can open at once under the resting pointer.
		await expect.element(page.getByRole("dialog").first()).toBeInTheDocument();
		await expect.element(page.getByRole("menu")).not.toBeInTheDocument();
		return menuTrigger;
	}

	async function expectFocusReturn(menuTrigger: ReturnType<typeof page.getByRole>) {
		await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
		await expect.element(menuTrigger).toHaveFocus();
	}

	describe.each([
		{ name: "a controlled dialog opened from a menu item", detached: false },
		{ name: "a dialog opened by a detached trigger in a menu", detached: true },
	])("focus return to the menu trigger from $name", ({ detached }) => {
		it("returns focus when an autofocused input has focus", async () => {
			const menuTrigger = await openDialog({ detached, content: "input" });

			// Closing the menu moves focus to its trigger after the input is autofocused.
			const input = page.getByRole("textbox");
			await userEvent.click(input);
			await expect.element(input).toHaveFocus();

			await userEvent.keyboard("[Escape]");

			await expectFocusReturn(menuTrigger);
		});

		it.each([
			{ name: "a nested popover", keepMounted: false },
			{ name: "a nested popover that stays mounted", keepMounted: true },
		])("returns focus when the dialog closes together with $name", async ({ keepMounted }) => {
			const menuTrigger = await openDialog({
				detached,
				content: "popover",
				popoverKeepMounted: keepMounted,
			});

			await userEvent.click(page.getByRole("button", { name: "Open popover" }));
			const closeAll = page.getByRole("button", { name: "Close all" });
			await vi.waitFor(() => {
				expect(page.getByTestId("popover").element()).toContainElement(
					document.activeElement as HTMLElement,
				);
			});

			await userEvent.click(closeAll);

			await expectFocusReturn(menuTrigger);
		});

		it("returns focus after a nested popover that stays mounted closed first", async () => {
			const menuTrigger = await openDialog({
				detached,
				content: "popover",
				popoverKeepMounted: true,
			});
			const popoverTrigger = page.getByRole("button", { name: "Open popover" });
			await userEvent.click(popoverTrigger);
			await vi.waitFor(() => {
				expect(page.getByTestId("popover").element()).toContainElement(
					document.activeElement as HTMLElement,
				);
			});

			await userEvent.keyboard("[Escape]");
			await expect.element(popoverTrigger).toHaveFocus();
			expect(page.getByRole("dialog").query()).not.toBe(null);

			await userEvent.keyboard("[Escape]");

			await expectFocusReturn(menuTrigger);
		});

		it("returns focus when the dialog closes from a nested popover opened by hover", async () => {
			const menuTrigger = await openDialog({
				detached,
				content: "popover",
				popoverOpenOnHover: true,
			});

			await userEvent.hover(page.getByRole("button", { name: "Open popover" }));
			// A popover opened by hover doesn't manage focus, so nothing else returns it.
			const closeAll = page.getByRole("button", { name: "Close all" });
			await expect.element(closeAll).toBeInTheDocument();
			(closeAll.element() as HTMLElement).focus();
			await expect.element(closeAll).toHaveFocus();

			await userEvent.keyboard("[Enter]");

			await expectFocusReturn(menuTrigger);
		});
	});

	it("returns focus to the menu trigger when a detached dialog trigger unmounts", async () => {
		await render(MenuDialogFromItem, { detached: true, content: "text" });
		const menuTrigger = page.getByRole("button", { name: "Open menu" });
		await userEvent.click(menuTrigger);
		await expect.element(page.getByRole("menu")).toHaveFocus();

		await userEvent.click(page.getByRole("menuitem", { name: "Open dialog" }));
		await expect.element(page.getByRole("dialog")).toBeInTheDocument();
		await expect.element(page.getByRole("menu")).not.toBeInTheDocument();

		await userEvent.keyboard("[Escape]");

		await expectFocusReturn(menuTrigger);
	});

	describe("return focus when opened from a popup item", () => {
		it.each([
			{ name: "keepMounted menu", preventTriggerFocus: false },
			// Safari and Firefox on macOS don't focus a pressed button.
			{
				name: "keepMounted menu that pressing did not focus",
				preventTriggerFocus: true,
			},
		])("returns focus to the $name trigger", async ({ preventTriggerFocus }) => {
			await render(MenuDialogFromItem, {
				keepMounted: true,
				preventTriggerFocus,
				itemText: "Custom",
			});
			const sourceTrigger = page.getByTestId("source-trigger");

			await userEvent.click(sourceTrigger);
			await userEvent.click(page.getByRole("menuitem", { name: "Custom" }));
			await expect.element(page.getByRole("button", { name: "Close" })).toHaveFocus();

			await userEvent.keyboard("[Escape]");

			await expect.element(sourceTrigger).toHaveFocus();
		});
	});

	describe("an alert dialog", () => {
		it("stays open while the menu whose item opened it closes", async () => {
			await render(MenuAlertDialogFromItem);
			const trigger = page.getByRole("button", { name: "Playlist" });
			await userEvent.click(trigger);

			await userEvent.click(page.getByRole("menuitem", { name: "Delete" }));

			await expect.element(page.getByRole("menu")).not.toBeInTheDocument();
			await expect.element(page.getByRole("alertdialog")).toBeVisible();
			await expect.element(page.getByRole("button", { name: "Cancel" })).toHaveFocus();

			await userEvent.click(page.getByRole("button", { name: "Cancel" }));

			await expect.element(page.getByRole("alertdialog")).not.toBeInTheDocument();
			await expect.element(trigger).toHaveFocus();
		});

		it("returns focus to the trigger from an alert dialog opened by an item after a screen reader press", async () => {
			await render(MenuAlertDialogFromItem);
			const trigger = page.getByRole("button", { name: "Playlist" });

			// The virtual cursor moves to the trigger without moving DOM focus off the previous control.
			(page.getByRole("button", { name: "Before" }).element() as HTMLElement).focus();
			screenReaderPress(trigger);

			const item = page.getByRole("menuitem", { name: "Delete" });
			await expect.element(item).toHaveFocus();
			screenReaderPress(item);

			const cancel = page.getByRole("button", { name: "Cancel" });
			await expect.element(cancel).toHaveFocus();
			screenReaderPress(cancel);

			await expect.element(trigger).toHaveFocus();
		});
	});
});
