// The dialog suite: the Root's cases Dialog and AlertDialog share (the alert variant changes only
// modality, pointer dismissal and the popup role): the trigger and reason a change reports, the
// Root's `close()` and `unmount()` actions, and a handle's payload open.

import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import type { Component } from "svelte";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { settle } from "../kit/kit-frames.js";
import { liftPopups } from "../kit/kit-style.js";
import ConformanceDialogTree from "./fixtures/conformance-dialog-tree.svelte";

// oxlint-disable-next-line typescript/no-explicit-any -- Dialog's and AlertDialog's parts have unrelated prop types
type AnyComponent = Component<any>;
// oxlint-disable-next-line typescript/no-explicit-any -- see above
type RootComponent = Component<any, { close(): void; unmount(): void }>;

interface SharedHandle {
	openWithPayload(payload: number): void;
	close(): void;
}

export interface DialogConformanceSetup {
	/** The component namespace to test (Dialog or AlertDialog). */
	parts: {
		Root: RootComponent;
		Trigger: AnyComponent;
		Portal: AnyComponent;
		Popup: AnyComponent;
		Close: AnyComponent;
		createHandle: () => unknown;
	};
	/** The `role` of the popup element. */
	popupRole: "dialog" | "alertdialog";
}

/**
 * Root behavior that Dialog and AlertDialog share. The alert mode only changes modality, pointer
 * dismissal and the popup role, so these cases run for both namespaces.
 */
export function describeDialogConformance(name: string, setup: () => DialogConformanceSetup): void {
	const { parts, popupRole } = setup();
	const { Root, Trigger, Portal, Popup, Close } = parts;
	const partProps = { Root, Trigger, Portal, Popup, Close };

	const queryPopup = () => page.getByRole(popupRole).query();

	describe(`${name} dialog conformance`, () => {
		// A page's styles put each popup above its modal backdrop.
		beforeEach(() => {
			liftPopups();
		});

		describe("prop: onOpenChange", () => {
			it("reports the trigger and reason when opened by a trigger and closed by a close button", async () => {
				const handleOpenChange = vi.fn();

				await render(ConformanceDialogTree, {
					...partProps,
					scenario: "trigger-and-close",
					rootProps: { onOpenChange: handleOpenChange },
				});

				const trigger = page.getByRole("button", { name: "Open", exact: true }).element();
				await userEvent.click(trigger);

				expect(handleOpenChange).toHaveBeenCalledTimes(1);
				expect(handleOpenChange).toHaveBeenNthCalledWith(
					1,
					true,
					expect.objectContaining({ reason: REASONS.triggerPress, trigger }),
				);

				await userEvent.click(page.getByRole("button", { name: "Close", exact: true }).element());

				expect(handleOpenChange).toHaveBeenCalledTimes(2);
				expect(handleOpenChange).toHaveBeenNthCalledWith(
					2,
					false,
					expect.objectContaining({ reason: REASONS.closePress, trigger }),
				);
			});
		});

		describe("prop: actionsRef", () => {
			it("unmounts the popup when the `unmount` method is called", async () => {
				const { component } = await render(ConformanceDialogTree, {
					...partProps,
					scenario: "trigger-only",
					rootProps: {
						onOpenChange: (open: boolean, details: { preventUnmountOnClose(): void }) => {
							if (!open) {
								details.preventUnmountOnClose();
							}
						},
					},
				});

				const trigger = page.getByRole("button", { name: "Open", exact: true }).element();
				await userEvent.click(trigger);
				expect(await page.getByRole(popupRole).findElement()).toBeVisible();

				// The modal backdrop covers the trigger: a script presses it, as the case is the trigger's
				// own toggle.
				(trigger as HTMLElement).click();
				await vi.waitFor(() => {
					expect(trigger).toHaveAttribute("aria-expanded", "false");
				});
				expect(page.getByRole(popupRole, { includeHidden: true }).element()).toHaveAttribute(
					"data-closed",
				);

				component.unmount();
				await settle();

				await vi.waitFor(() => {
					expect(page.getByRole(popupRole, { includeHidden: true }).query()).toBe(null);
				});
			});

			it("clears manual unmount state after the `unmount` method is called", async () => {
				let shouldPreventUnmount = true;

				const { component } = await render(ConformanceDialogTree, {
					...partProps,
					scenario: "trigger-and-close",
					rootProps: {
						onOpenChange: (open: boolean, details: { preventUnmountOnClose(): void }) => {
							if (!open && shouldPreventUnmount) {
								shouldPreventUnmount = false;
								details.preventUnmountOnClose();
							}
						},
					},
				});

				const trigger = page.getByRole("button", { name: "Open", exact: true }).element();
				await userEvent.click(trigger);
				expect(await page.getByRole(popupRole).findElement()).toBeVisible();

				await userEvent.click(page.getByRole("button", { name: "Close", exact: true }).element());
				await vi.waitFor(() => {
					expect(trigger).toHaveAttribute("aria-expanded", "false");
				});
				expect(page.getByRole(popupRole, { includeHidden: true }).element()).toHaveAttribute(
					"data-closed",
				);

				component.unmount();
				await settle();
				await vi.waitFor(() => {
					expect(page.getByRole(popupRole, { includeHidden: true }).query()).toBe(null);
				});

				// The next close unmounts on its own again.
				await userEvent.click(trigger);
				expect(await page.getByRole(popupRole).findElement()).toBeVisible();

				await userEvent.click(page.getByRole("button", { name: "Close", exact: true }).element());
				await vi.waitFor(() => {
					expect(page.getByRole(popupRole, { includeHidden: true }).query()).toBe(null);
				});
			});

			it("closes the popup when the `close` method is called", async () => {
				const handleOpenChange = vi.fn();

				const { component } = await render(ConformanceDialogTree, {
					...partProps,
					scenario: "default-open",
					rootProps: { onOpenChange: handleOpenChange },
				});

				expect(page.getByRole(popupRole).element()).toBeVisible();

				component.close();
				await settle();

				await vi.waitFor(() => {
					expect(queryPopup()).toBe(null);
				});
				expect(handleOpenChange).toHaveBeenCalledTimes(1);
				expect(handleOpenChange).toHaveBeenNthCalledWith(
					1,
					false,
					expect.objectContaining({ reason: REASONS.imperativeAction }),
				);
			});
		});

		describe("imperative actions on the handle", () => {
			it("opens with a payload set programmatically", async () => {
				const handle = parts.createHandle() as SharedHandle;
				await render(ConformanceDialogTree, { ...partProps, scenario: "payload", handle });

				const trigger1 = page.getByRole("button", { name: "Trigger 1", exact: true }).element();
				const trigger2 = page.getByRole("button", { name: "Trigger 2", exact: true }).element();
				expect(queryPopup()).toBe(null);

				handle.openWithPayload(8);
				await settle();
				await vi.waitFor(() => {
					expect(queryPopup()).not.toBe(null);
				});

				expect(page.getByTestId("content").element()).toHaveTextContent("8");
				expect(trigger1).toHaveAttribute("aria-expanded", "false");
				expect(trigger2).toHaveAttribute("aria-expanded", "false");

				handle.close();
				await settle();
				await vi.waitFor(() => {
					expect(queryPopup()).toBe(null);
				});
			});
		});
	});
}
