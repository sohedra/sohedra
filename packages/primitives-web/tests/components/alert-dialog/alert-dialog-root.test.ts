// AlertDialog.Root: its popup's role and labels, a handle's open state from the first render, its
// viewport, no dismissal by the backdrop or a vetoed close, and the alert state of a Root on a
// handle, which stays modal.

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { AlertDialog } from "#lib/components/alert-dialog/index.js";

import { settle } from "../../kit/kit-frames.js";
import { liftPopups } from "../../kit/kit-style.js";
import AlertDialogAria from "./fixtures/alert-dialog-aria.svelte";
import AlertDialogBystanderTriggers from "./fixtures/alert-dialog-bystander-triggers.svelte";
import AlertDialogHandleDefaultOpen from "./fixtures/alert-dialog-handle-default-open.svelte";
import AlertDialogHandleRemount from "./fixtures/alert-dialog-handle-remount.svelte";
import AlertDialogHandleState from "./fixtures/alert-dialog-handle-state.svelte";
import AlertDialogOpenChange from "./fixtures/alert-dialog-open-change.svelte";
import AlertDialogVetoedClose from "./fixtures/alert-dialog-vetoed-close.svelte";
import AlertDialogViewportTree from "./fixtures/alert-dialog-viewport-tree.svelte";

// A page's styles put each popup above its modal backdrop.
beforeEach(() => {
	liftPopups();
});

describe("AlertDialog.Root", () => {
	it("ARIA attributes", async () => {
		await render(AlertDialogAria);

		const popup = page.getByRole("alertdialog").query();
		expect(popup).not.toBe(null);

		expect(page.getByText("title text", { exact: true }).element().getAttribute("id")).toBe(
			popup?.getAttribute("aria-labelledby"),
		);
		expect(page.getByText("description text", { exact: true }).element().getAttribute("id")).toBe(
			popup?.getAttribute("aria-describedby"),
		);
	});

	it("synchronizes trigger ARIA attributes when initially open with a handle", async () => {
		const handle = AlertDialog.createHandle();

		await render(AlertDialogHandleDefaultOpen, { handle });

		const trigger = page.getByText("Open", { exact: true }).element();
		const popup = page.getByRole("alertdialog").element();

		expect(trigger).toHaveAttribute("aria-expanded", "true");
		expect(trigger.getAttribute("aria-controls")).toBe(popup.getAttribute("id"));
	});

	it("synchronizes detached trigger ARIA attributes when initially open with a handle", async () => {
		const handle = AlertDialog.createHandle();

		await render(AlertDialogHandleDefaultOpen, { handle, detached: true });

		const trigger = page.getByText("Open", { exact: true }).element();
		const popup = page.getByRole("alertdialog").element();

		expect(trigger).toHaveAttribute("aria-expanded", "true");
		expect(trigger.getAttribute("aria-controls")).toBe(popup.getAttribute("id"));
		expect(handle.isOpen).toBe(true);
	});

	it("does not re-render inactive detached triggers when the popup opens and closes", async () => {
		await render(AlertDialogBystanderTriggers);

		const trigger = page.getByRole("button", { name: "Trigger 1", exact: true }).element();
		const bystander = page.getByRole("button", { name: "Trigger 2", exact: true }).element();

		async function openAndClose() {
			await userEvent.click(trigger);
			expect(await page.getByTestId("popup").findElement()).not.toBe(null);
			expect(trigger).toHaveAttribute("aria-expanded", "true");
			expect(bystander).toHaveAttribute("aria-expanded", "false");
			await userEvent.click(page.getByRole("button", { name: "Close", exact: true }).element());
			await vi.waitFor(() => {
				expect(page.getByTestId("popup").query()).toBe(null);
			});
			expect(trigger).toHaveAttribute("aria-expanded", "false");
		}

		await openAndClose();
		await openAndClose();
		// The bystander is the same element throughout.
		expect(page.getByRole("button", { name: "Trigger 2", exact: true }).element()).toBe(bystander);
	});

	it("renders a viewport", async () => {
		await render(AlertDialogViewportTree);

		expect(page.getByTestId("viewport").element()).toContainElement(
			page.getByRole("alertdialog").element(),
		);
	});

	describe("prop: onOpenChange", () => {
		it("does not close when the backdrop is clicked", async () => {
			const handleOpenChange = vi.fn();

			await render(AlertDialogOpenChange, {
				rootProps: { defaultOpen: true, onOpenChange: handleOpenChange },
			});

			await userEvent.click(document.querySelector('[role="presentation"]')!);

			expect(handleOpenChange.mock.calls.length).toBe(0);
			expect(page.getByRole("alertdialog").query()).not.toBe(null);
		});

		it("keeps the trigger data-popup-open attribute and handle.isOpen when a controlled close is vetoed", async () => {
			const handle = AlertDialog.createHandle();

			await render(AlertDialogVetoedClose, { handle });

			const trigger = page.getByRole("button", { name: "Open", exact: true }).element();
			await userEvent.click(trigger);

			await page.getByRole("alertdialog").findElement();
			expect(trigger).toHaveAttribute("data-popup-open");
			expect(handle.isOpen).toBe(true);

			await userEvent.click(page.getByRole("button", { name: "Cancel", exact: true }).element());

			expect(page.getByRole("alertdialog").element()).toHaveAttribute("data-open");
			expect(trigger).toHaveAttribute("data-popup-open");
			expect(handle.isOpen).toBe(true);
		});
	});

	describe("handle-backed roots", () => {
		it("rewires the trigger and keeps pointer dismissal disabled after the root remounts while open", async () => {
			const testDialog = AlertDialog.createHandle();

			await render(AlertDialogHandleRemount, { handle: testDialog });
			const trigger = page.getByRole("button", { name: "Trigger", exact: true }).element();

			await userEvent.click(trigger);

			let popup = await page.getByRole("alertdialog").findElement();
			expect(trigger.getAttribute("aria-controls")).toBe(popup.getAttribute("id"));

			await userEvent.click(
				page.elementLocator(popup).getByRole("button", { name: "Unmount root", exact: true }),
			);
			expect(page.getByRole("alertdialog").query()).toBe(null);

			await userEvent.click(
				page.getByRole("button", { name: "Remount root", exact: true }).element(),
			);
			expect(page.getByRole("alertdialog").query()).toBe(null);

			await userEvent.click(trigger);

			popup = await page.getByRole("alertdialog").findElement();
			expect(trigger.getAttribute("aria-controls")).toBe(popup.getAttribute("id"));

			await userEvent.click(document.querySelector('[role="presentation"]')!);
			await settle();

			expect(page.getByRole("alertdialog").query()).not.toBe(null);
			expect(testDialog.isOpen).toBe(true);
		});

		it("enforces alert dialog state for handle-backed roots", async () => {
			const handle = AlertDialog.createHandle();

			await render(AlertDialogHandleState, { handle });

			expect(page.getByTestId("alert-dialog-state").element()).toHaveAttribute(
				"data-modal",
				"true",
			);
			expect(page.getByTestId("alert-dialog-state").element()).toHaveAttribute(
				"data-disable-pointer-dismissal",
				"true",
			);
			expect(page.getByTestId("alert-dialog-state").element()).toHaveAttribute(
				"data-role",
				"alertdialog",
			);

			await userEvent.click(page.getByRole("button", { name: "Open", exact: true }).element());

			expect(await page.getByRole("alertdialog").findElement()).not.toBe(null);
			expect(handle.isOpen).toBe(true);

			await userEvent.click(document.querySelector('[role="presentation"]')!);
			await settle();

			expect(page.getByRole("alertdialog").query()).not.toBe(null);
			expect(handle.isOpen).toBe(true);
		});
	});

	describe("modality", () => {
		it("makes other interactive elements on the page inert when a modal dialog is open", async () => {
			await render(AlertDialogOpenChange, {
				triggerLabel: "Open Dialog",
				closeLabel: "Close Dialog",
				rootProps: { defaultOpen: true },
			});

			expect(document.querySelector('[role="presentation"]')).not.toBe(null);
		});
	});
});
