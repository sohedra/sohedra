// Several triggers of one dialog, inside the Root or detached on a handle: a reactive payload, and
// the triggers kept in sync when the Root remounts or the handle is re-created.

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { Dialog } from "#lib/components/dialog/index.js";

import { settle } from "../../kit/kit-frames.js";
import { liftPopups } from "../../kit/kit-style.js";
import DialogDetachedAccessorPayload from "./fixtures/dialog-detached-accessor-payload.svelte";
import DialogDetachedContainedPayloads from "./fixtures/dialog-detached-contained-payloads.svelte";
import DialogDetachedControlledRemount from "./fixtures/dialog-detached-controlled-remount.svelte";
import DialogDetachedNonmodalTwoTriggers from "./fixtures/dialog-detached-nonmodal-two-triggers.svelte";
import DialogDetachedRecreatedHandle from "./fixtures/dialog-detached-recreated-handle.svelte";
import DialogDetachedRemountRoot from "./fixtures/dialog-detached-remount-root.svelte";

// A page's styles put each popup above its modal backdrop.
beforeEach(() => {
	liftPopups();
});

describe("Dialog.Trigger", () => {
	describe.skipIf(false)("multiple triggers within Root", () => {
		it("keeps the payload reactive", async () => {
			await render(DialogDetachedContainedPayloads);

			const trigger1 = page.getByRole("button", { name: "Dialog 1", exact: true }).element();
			await userEvent.click(trigger1);
			await vi.waitFor(() => {
				expect(page.getByTestId("content").element().textContent).toBe("1");
			});

			const updateButton = page
				.getByRole("button", { name: "Update payloads", exact: true })
				.element();
			await userEvent.click(updateButton);
			await vi.waitFor(() => {
				expect(page.getByTestId("content").element().textContent).toBe("8");
			});
		});
	});

	describe.skipIf(false)("multiple detached triggers", () => {
		it("attaches fresh root state when the root remounts after being unmounted while open", async () => {
			const testDialog = Dialog.createHandle<number>();

			await render(DialogDetachedRemountRoot, {
				handle: testDialog,
				triggers: [
					{ id: "trigger-1", label: "Trigger 1" },
					{ id: "trigger-2", label: "Trigger 2" },
				],
			});
			const trigger1 = page.getByRole("button", { name: "Trigger 1", exact: true }).element();
			const trigger2 = page.getByRole("button", { name: "Trigger 2", exact: true }).element();

			await userEvent.click(trigger1);
			await vi.waitFor(() => {
				expect(page.getByRole("dialog").element()).toBeVisible();
			});

			await userEvent.click(
				page.getByRole("button", { name: "Unmount root", exact: true }).element(),
			);
			expect(page.getByRole("dialog").query()).toBe(null);

			await userEvent.click(
				page.getByRole("button", { name: "Remount root", exact: true }).element(),
			);
			expect(page.getByRole("dialog").query()).toBe(null);
			await vi.waitFor(() => {
				expect(trigger1).toHaveAttribute("aria-expanded", "false");
			});

			await userEvent.click(trigger1);
			await vi.waitFor(() => {
				expect(page.getByRole("dialog").element()).toBeVisible();
			});

			expect(trigger1).toHaveAttribute("aria-expanded", "true");
			expect(trigger1.getAttribute("aria-controls")).toBe(
				page.getByRole("dialog").element().getAttribute("id"),
			);
			expect(trigger2).toHaveAttribute("aria-expanded", "false");
		});

		it("resets stale payload when a handle-backed root remounts", async () => {
			const testDialog = Dialog.createHandle<number>();

			await render(DialogDetachedRemountRoot, { handle: testDialog });

			expect(page.getByTestId("payload").element().textContent).toBe("No payload");

			testDialog.openWithPayload(8);
			await settle();
			await vi.waitFor(() => {
				expect(page.getByRole("dialog").element()).toBeVisible();
			});
			expect(page.getByTestId("payload").element().textContent).toBe("8");

			await userEvent.click(
				page.getByRole("dialog").getByRole("button", { name: "Unmount root", exact: true }),
			);
			expect(page.getByTestId("payload").query()).toBe(null);

			await userEvent.click(
				page.getByRole("button", { name: "Remount root", exact: true }).element(),
			);
			expect(page.getByRole("dialog").query()).toBe(null);
			expect(page.getByTestId("payload").element().textContent).toBe("No payload");
		});

		it("notifies persistent detached triggers after attaching fresh root state on remount", async () => {
			const testDialog = Dialog.createHandle<number>();

			await render(DialogDetachedRemountRoot, {
				handle: testDialog,
				triggers: [{ id: "trigger", label: "Trigger" }],
			});
			const trigger = page.getByRole("button", { name: "Trigger", exact: true }).element();

			await userEvent.click(trigger);
			await vi.waitFor(() => {
				expect(page.getByRole("dialog").element()).toBeVisible();
			});

			expect(trigger).toHaveAttribute("aria-expanded", "true");
			expect(trigger.getAttribute("aria-controls")).toBe(
				page.getByRole("dialog").element().getAttribute("id"),
			);

			await userEvent.click(
				page.getByRole("dialog").getByRole("button", { name: "Unmount root", exact: true }),
			);
			expect(page.getByRole("dialog").query()).toBe(null);

			await userEvent.click(
				page.getByRole("button", { name: "Remount root", exact: true }).element(),
			);
			expect(page.getByRole("dialog").query()).toBe(null);

			await vi.waitFor(() => {
				expect(trigger).toHaveAttribute("aria-expanded", "false");
			});
			expect(trigger).not.toHaveAttribute("aria-controls");
		});

		it("resets stale controlled open state when a handle-backed root remounts uncontrolled", async () => {
			await render(DialogDetachedControlledRemount, {
				handle: Dialog.createHandle(),
				initialMode: "controlled",
				remountMode: "uncontrolled",
			});

			await vi.waitFor(() => {
				expect(page.getByRole("dialog").element()).toBeVisible();
			});

			await userEvent.click(
				page.getByRole("dialog").getByRole("button", { name: "Unmount root", exact: true }),
			);
			expect(page.getByRole("dialog").query()).toBe(null);

			await userEvent.click(
				page.getByRole("button", { name: "Remount uncontrolled root", exact: true }).element(),
			);
			expect(page.getByRole("dialog").query()).toBe(null);
		});

		it("does not warn when a handle-backed root remounts controlled after being uncontrolled", async () => {
			const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});

			try {
				await render(DialogDetachedControlledRemount, {
					handle: Dialog.createHandle(),
					initialMode: "uncontrolled",
					remountMode: "controlled",
				});

				await userEvent.click(
					page.getByRole("button", { name: "Unmount root", exact: true }).element(),
				);
				expect(page.getByRole("dialog").query()).toBe(null);

				await userEvent.click(
					page.getByRole("button", { name: "Remount controlled root", exact: true }).element(),
				);
				await vi.waitFor(() => {
					expect(page.getByRole("dialog").element()).toBeVisible();
				});

				expect(consoleError).not.toHaveBeenCalled();
			} finally {
				consoleError.mockRestore();
			}
		});

		it("keeps ARIA controls in sync when a detached handle is recreated while open", async () => {
			const screen = await render(DialogDetachedRecreatedHandle, {
				handle: Dialog.createHandle(),
			});

			let trigger = page.getByRole("button", { name: "Trigger", exact: true }).element();
			let popup = await page.getByTestId("popup").findElement();

			await vi.waitFor(() => {
				expect(trigger.getAttribute("aria-controls")).toBe(popup.getAttribute("id"));
			});

			await screen.rerender({ handle: Dialog.createHandle() });

			trigger = page.getByRole("button", { name: "Trigger", exact: true }).element();
			popup = await page.getByTestId("popup").findElement();

			await vi.waitFor(() => {
				expect(trigger.getAttribute("aria-controls")).toBe(popup.getAttribute("id"));
			});
		});

		it("keeps the payload reactive", async () => {
			await render(DialogDetachedAccessorPayload);

			const trigger1 = page.getByRole("button", { name: "Dialog 1", exact: true }).element();
			await userEvent.click(trigger1);
			await vi.waitFor(() => {
				expect(page.getByTestId("content").element().textContent).toBe("1");
			});

			const updateButton = page
				.getByRole("button", { name: "Update payloads", exact: true })
				.element();
			await userEvent.click(updateButton);
			await vi.waitFor(() => {
				expect(page.getByTestId("content").element().textContent).toBe("8");
			});
		});

		it("closes a non-modal dialog with Escape from an inactive detached trigger", async () => {
			await render(DialogDetachedNonmodalTwoTriggers);

			await userEvent.click(page.getByRole("button", { name: "Trigger 1", exact: true }).element());
			await vi.waitFor(() => {
				expect(page.getByRole("dialog").element()).toBeVisible();
			});

			const inactiveTrigger = page
				.getByRole("button", { name: "Trigger 2", exact: true })
				.element();
			inactiveTrigger.focus();
			await settle();
			await userEvent.keyboard("{Escape}");

			await vi.waitFor(() => {
				expect(page.getByRole("dialog").query()).toBe(null);
			});
		});
	});
});
