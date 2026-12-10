// Menu.Popup nested popups: dialogs nested in a menu (Shift+Tab, focus as the pointer leaves the
// item, Escape) and a modal menu nested in a dialog, whose outside press leaves the dialog open.

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type {} from "#lib/components/menu/menu-types.js";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import MenuDialogInMenu from "./fixtures/menu-dialog-in-menu.svelte";
import MenuInDialog from "./fixtures/menu-in-dialog.svelte";
import MenuRootBNestedDialog from "./fixtures/menu-root-b-nested-dialog.svelte";

describe("Menu.Root", () => {
	beforeEach(async () => {
		await userEvent.unhover(document.body);
	});

	describe.each([
		{ name: "contained triggers", variant: "contained" as const },
		{ name: "detached triggers", variant: "detached" as const },
	])("when using $name", () => {
		describe("nested popups", () => {
			it("keeps the menu and dialog open when pressing Shift+Tab inside a nested dialog", async () => {
				await render(MenuRootBNestedDialog, { kind: "dialog" });

				const menuTrigger = page.getByTestId("menu-trigger").element();
				await userEvent.click(menuTrigger);

				await vi.waitFor(() => {
					expect(page.getByTestId("menu-popup").query()).not.toBe(null);
				});

				const dialogTrigger = page.getByTestId("dialog-trigger").element();
				await userEvent.click(dialogTrigger);

				await vi.waitFor(() => {
					expect(page.getByTestId("dialog-popup").query()).not.toBe(null);
				});

				const dialogButton = page.getByTestId("dialog-button").element();
				dialogButton.focus();
				await settle();

				await vi.waitFor(() => {
					expect(dialogButton).toHaveFocus();
				});

				// Shift+Tab inside the dialog should NOT close the menu or the dialog
				await userEvent.keyboard("{Shift>}{Tab}{/Shift}");

				await settle();

				// Both menu and dialog should still be open
				expect(page.getByTestId("menu-popup").element()).toBeInTheDocument();
				expect(page.getByTestId("dialog-popup").element()).toBeInTheDocument();
			});

			it("keeps focus in a nested alert dialog popup when the pointer leaves the triggering menu item", async () => {
				await render(MenuRootBNestedDialog, { kind: "alert-dialog" });

				await userEvent.click(page.getByTestId("menu-trigger").element());

				const alertDialogTrigger = await vi.waitFor(() =>
					page.getByTestId("alert-dialog-trigger").element(),
				);
				await userEvent.click(alertDialogTrigger);

				const menuPopup = page.getByTestId("menu-popup").element();
				const alertDialogPopup = await vi.waitFor(() =>
					page.getByTestId("alert-dialog-popup").element(),
				);

				await vi.waitFor(() => {
					expect(alertDialogPopup.contains(document.activeElement)).toBe(true);
				});

				dispatch(alertDialogTrigger, "pointerleave", {
					pointerType: "mouse",
					relatedTarget: document.body,
				});

				await vi.waitFor(() => {
					expect(alertDialogPopup.contains(document.activeElement)).toBe(true);
				});
				expect(menuPopup.contains(document.activeElement)).toBe(false);
			});

			it("keeps pending focus in a nested dialog when the pointer leaves the triggering menu item", async () => {
				await render(MenuRootBNestedDialog, { kind: "dialog-div" });

				await userEvent.click(page.getByTestId("menu-trigger").element());
				// The menu takes its initial focus before frames are held: in Svelte's async mode it
				// waits a frame for `tick()`, and held back it would land after the dialog's.
				await expect.element(page.getByTestId("menu-popup")).toHaveFocus();

				const frameCallbacks = new Map<number, FrameRequestCallback>();
				let frameId = 0;
				const requestAnimationFrameSpy = vi
					.spyOn(window, "requestAnimationFrame")
					.mockImplementation((callback) => {
						frameId += 1;
						frameCallbacks.set(frameId, callback);
						return frameId;
					});
				const cancelAnimationFrameSpy = vi
					.spyOn(window, "cancelAnimationFrame")
					.mockImplementation((id) => {
						frameCallbacks.delete(id);
					});

				try {
					const dialogTrigger = await vi.waitFor(() =>
						page.getByTestId("dialog-trigger").element(),
					);
					dispatch(dialogTrigger, "click");
					await settle();
					dispatch(dialogTrigger, "pointerleave", {
						pointerType: "mouse",
						relatedTarget: document.body,
					});

					const dialogClose = await vi.waitFor(() => page.getByTestId("dialog-close").element());

					await vi.waitFor(() => {
						expect(frameCallbacks.size).toBeGreaterThan(0);
					});

					// Each try runs the frames requested so far: in Svelte's async mode, `tick()` waits for a
					// frame, so the dialog asks for its focus frame only once the first frames have run.
					await vi.waitFor(async () => {
						const callbacks = Array.from(frameCallbacks.values());
						frameCallbacks.clear();
						callbacks.forEach((callback) => callback(performance.now()));
						await settle();
						expect(dialogClose).toHaveFocus();
					});

					expect(page.getByTestId("menu-popup").element().contains(document.activeElement)).toBe(
						false,
					);
				} finally {
					requestAnimationFrameSpy.mockRestore();
					cancelAnimationFrameSpy.mockRestore();
				}
			});
		});
	});
});

describe("<Dialog.Root />", () => {
	describe.each([
		{ name: "contained triggers", variant: "contained" as const },
		{ name: "detached triggers", variant: "detached" as const },
		{ name: "multiple detached triggers", variant: "multiple" as const },
	])("when using $name", ({ variant }) => {
		describe("nested popups", () => {
			it("should not dismiss the dialog when dismissing outside a nested modal menu", async () => {
				await render(MenuInDialog, { variant });

				await userEvent.click(page.getByRole("button", { name: "Open" }));
				await vi.waitFor(() => {
					expect(page.getByRole("dialog").query()).not.toBe(null);
				});

				await userEvent.click(page.getByRole("button", { name: "Open menu" }));
				await vi.waitFor(() => {
					expect(page.getByRole("menu").query()).not.toBe(null);
				});

				const menuPositioner = page.getByTestId("menu-positioner").element();
				const menuInternalBackdrop = menuPositioner.previousElementSibling as HTMLElement;
				await userEvent.click(menuInternalBackdrop);

				await vi.waitFor(() => {
					expect(page.getByRole("menu").query()).toBe(null);
				});
				await vi.waitFor(() => {
					expect(page.getByRole("dialog").query()).not.toBe(null);
				});

				const dialogPopup = page.getByTestId("dialog-popup").element();
				const dialogInternalBackdrop = dialogPopup.previousElementSibling
					?.previousElementSibling as HTMLElement;
				await userEvent.click(dialogInternalBackdrop);

				await vi.waitFor(() => {
					expect(page.getByRole("dialog").query()).toBe(null);
				});
			});

			it("should not close the parent menu when Escape is pressed in a nested dialog", async () => {
				await render(MenuDialogInMenu, { variant });

				await userEvent.click(page.getByRole("button", { name: "Open menu" }));
				await vi.waitFor(() => {
					expect(page.getByRole("menu").query()).not.toBe(null);
				});

				await userEvent.click(page.getByRole("menuitem", { name: "Open dialog" }));
				await vi.waitFor(() => {
					expect(page.getByRole("dialog").query()).not.toBe(null);
				});

				await userEvent.keyboard("[Escape]");

				await vi.waitFor(() => {
					expect(page.getByRole("dialog").query()).toBe(null);
				});
				await vi.waitFor(() => {
					expect(page.getByRole("menu").query()).not.toBe(null);
				});
			});
		});
	});
});
