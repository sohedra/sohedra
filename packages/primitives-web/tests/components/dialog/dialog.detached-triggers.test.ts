// Detached triggers beyond the shared suite: inactive triggers stay as they are, a handle-backed
// dialog's nesting and stacking, Escape from an inactive trigger, and the handle's imperative
// opens by id and with a payload.

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { Dialog } from "#lib/components/dialog/index.js";

import { settle } from "../../kit/kit-frames.js";
import { liftPopups } from "../../kit/kit-style.js";
import DialogDetachedClosedSibling from "./fixtures/dialog-detached-closed-sibling.svelte";
import DialogDetachedHelpOverSection from "./fixtures/dialog-detached-help-over-section.svelte";
import DialogDetachedInPopover from "./fixtures/dialog-detached-in-popover.svelte";
import DialogDetachedNestedChild from "./fixtures/dialog-detached-nested-child.svelte";
import DialogDetachedNestedHandles from "./fixtures/dialog-detached-nested-handles.svelte";
import DialogDetachedProgrammaticPayload from "./fixtures/dialog-detached-programmatic-payload.svelte";
import DialogDetachedRemountRoot from "./fixtures/dialog-detached-remount-root.svelte";
import DialogDetachedRootSwitch from "./fixtures/dialog-detached-root-switch.svelte";
import DialogDetachedThreeTriggers from "./fixtures/dialog-detached-three-triggers.svelte";

// A page's styles put each popup above its modal backdrop.
beforeEach(() => {
	liftPopups();
});

describe("Dialog.Root", () => {
	// Inactive triggers keep their attributes as the popup opens, closes and moves.
	describe("does not re-render inactive triggers", () => {
		async function renderDialog() {
			const handle = Dialog.createHandle();
			await render(DialogDetachedThreeTriggers, { handle });
			return {
				handle,
				trigger1: page
					.getByRole("button", { name: "Trigger 1", exact: true })
					.element() as HTMLElement,
				trigger2: page
					.getByRole("button", { name: "Trigger 2", exact: true })
					.element() as HTMLElement,
			};
		}

		async function expectOpenedBy(trigger: HTMLElement) {
			expect(await page.getByTestId("popup").findElement()).not.toBe(null);
			await vi.waitFor(() => {
				expect(trigger).toHaveAttribute("aria-expanded", "true");
			});
		}

		async function expectClosed(trigger: HTMLElement) {
			await vi.waitFor(() => {
				expect(page.getByTestId("popup").query()).toBe(null);
			});
			expect(trigger).toHaveAttribute("aria-expanded", "false");
		}

		it("when the popup opens and closes", async () => {
			const { trigger1 } = await renderDialog();

			async function openAndClose() {
				await userEvent.click(trigger1);
				await expectOpenedBy(trigger1);
				await userEvent.keyboard("[Escape]");
				await expectClosed(trigger1);
			}

			await openAndClose();
			await openAndClose();
		});

		it("when the popup moves to another trigger", async () => {
			const { handle, trigger1, trigger2 } = await renderDialog();

			handle.open("trigger-1");
			await settle();
			await expectOpenedBy(trigger1);
			handle.open("trigger-2");
			await settle();
			await expectOpenedBy(trigger2);
			expect(trigger1).toHaveAttribute("aria-expanded", "false");
			handle.close();
			await settle();
			await expectClosed(trigger2);
		});
	});

	it("closes a nonmodal dialog on Escape from an inactive trigger inside a popover on every open", async () => {
		await render(DialogDetachedInPopover);

		async function openThenEscapeFromInactiveTrigger() {
			await userEvent.click(
				page
					.getByRole("button", { name: "Dialog trigger 1", exact: true })
					.element() as HTMLElement,
			);
			expect(await page.getByTestId("dialog").findElement()).not.toBe(null);

			page.getByRole("button", { name: "Dialog trigger 2", exact: true }).element().focus();
			await settle();
			await userEvent.keyboard("[Escape]");

			await vi.waitFor(() => {
				expect(page.getByTestId("dialog").query()).toBe(null);
			});
			expect(page.getByTestId("popover").query()).not.toBe(null);
		}

		await openThenEscapeFromInactiveTrigger();
		await openThenEscapeFromInactiveTrigger();
		await openThenEscapeFromInactiveTrigger();
	});

	it("opens a handle-backed dialog as topmost over a dialog that opened while it was closed", async () => {
		await render(DialogDetachedHelpOverSection);

		async function openHelp() {
			await userEvent.click(page.getByRole("button", { name: "Open help", exact: true }).element());
			expect(await page.getByTestId("help").findElement()).not.toBe(null);
			expect(page.getByTestId("help").element()).not.toHaveAttribute("data-nested-dialog-open");
			expect(page.getByTestId("help").element().style.getPropertyValue("--nested-dialogs")).toBe(
				"0",
			);
		}

		await userEvent.click(
			page.getByRole("button", { name: "Open section", exact: true }).element(),
		);
		expect(await page.getByTestId("section").findElement()).not.toBe(null);

		await openHelp();
		await userEvent.keyboard("[Escape]");
		await vi.waitFor(() => {
			expect(page.getByTestId("help").query()).toBe(null);
		});
		expect(page.getByTestId("section").query()).not.toBe(null);

		await openHelp();
		await userEvent.click(page.getByTestId("help-backdrop").element());
		await vi.waitFor(() => {
			expect(page.getByTestId("help").query()).toBe(null);
		});
		expect(page.getByTestId("section").query()).not.toBe(null);
	});

	it("resets nested state recorded while open when a handle-backed dialog closes", async () => {
		const help = Dialog.createHandle();
		const section = Dialog.createHandle();

		await render(DialogDetachedNestedHandles, { help, section });

		help.open(null);
		await settle();
		section.open(null);
		await settle();
		expect(await page.getByTestId("section").findElement()).not.toBe(null);
		await vi.waitFor(() => {
			expect(page.getByTestId("help").element()).toHaveAttribute("data-nested-dialog-open");
		});

		// The section dialog stays open, so it never sends a zeroed count.
		help.close();
		await settle();
		await vi.waitFor(() => {
			expect(page.getByTestId("help").query()).toBe(null);
		});
		expect(page.getByTestId("section").query()).not.toBe(null);

		help.open(null);
		await settle();
		expect(await page.getByTestId("help").findElement()).not.toHaveAttribute(
			"data-nested-dialog-open",
		);
		expect(page.getByTestId("help").element().style.getPropertyValue("--nested-dialogs")).toBe("0");
	});

	it("updates the parent nested state each time a handle-backed nested dialog opens and closes", async () => {
		await render(DialogDetachedNestedChild);

		const parent = await page.getByTestId("parent").findElement();

		async function openAndCloseChild() {
			await userEvent.click(
				page.getByRole("button", { name: "Open child", exact: true }).element(),
			);
			expect(await page.getByTestId("child").findElement()).not.toBe(null);
			await vi.waitFor(() => {
				expect(parent).toHaveAttribute("data-nested-dialog-open");
			});
			expect(parent.style.getPropertyValue("--nested-dialogs")).toBe("1");

			await userEvent.click(
				page.getByRole("button", { name: "Close child", exact: true }).element(),
			);
			await vi.waitFor(() => {
				expect(page.getByTestId("child").query()).toBe(null);
			});
			expect(parent).not.toHaveAttribute("data-nested-dialog-open");
			expect(parent.style.getPropertyValue("--nested-dialogs")).toBe("0");
		}

		await openAndCloseChild();
		await openAndCloseChild();
	});

	it("keeps the parent nested state when a closed handle-backed nested dialog mounts", async () => {
		const handleParentOpenChange = vi.fn();

		await render(DialogDetachedClosedSibling, {
			onOpenChange: handleParentOpenChange,
		});

		await page.getByTestId("nested").findElement();
		await vi.waitFor(() => {
			expect(page.getByTestId("parent").element()).toHaveAttribute("data-nested-dialog-open");
		});

		// The parent isn't topmost while the nested dialog is open, so its backdrop doesn't dismiss it.
		// Forced: the nested dialog's backdrop covers the parent's, so the press lands on it.
		await userEvent.click(page.getByTestId("parent-backdrop").element(), { force: true });
		expect(handleParentOpenChange).not.toHaveBeenCalled();
		expect(page.getByTestId("parent").element()).toBeVisible();
	});

	describe("imperative actions on the handle", () => {
		it("associates an imperative open-by-id with a persistent detached trigger after the root remounts", async () => {
			const dialog = Dialog.createHandle<number>();

			await render(DialogDetachedRemountRoot, {
				handle: dialog,
				triggers: [{ id: "trigger", label: "Trigger", payload: 7 }],
			});
			const trigger = page.getByRole("button", { name: "Trigger", exact: true }).element();

			dialog.open("trigger");
			await settle();
			await vi.waitFor(() => {
				expect(page.getByRole("dialog").element()).toBeVisible();
			});
			expect(trigger).toHaveAttribute("aria-expanded", "true");
			expect(trigger.getAttribute("aria-controls")).toBe(
				page.getByRole("dialog").element().getAttribute("id"),
			);
			expect(page.getByTestId("payload").element().textContent).toBe("7");

			await userEvent.click(
				page.getByRole("dialog").getByRole("button", { name: "Unmount root", exact: true }),
			);
			expect(page.getByRole("dialog").query()).toBe(null);

			await userEvent.click(
				page.getByRole("button", { name: "Remount root", exact: true }).element(),
			);
			await vi.waitFor(() => {
				expect(trigger).toHaveAttribute("aria-expanded", "false");
			});

			// The trigger stayed mounted across the remount, so an imperative open-by-id must still
			// associate it (ARIA + payload), not open unassociated.
			dialog.open("trigger");
			await settle();
			await vi.waitFor(() => {
				expect(page.getByRole("dialog").element()).toBeVisible();
			});
			expect(trigger).toHaveAttribute("aria-expanded", "true");
			expect(trigger.getAttribute("aria-controls")).toBe(
				page.getByRole("dialog").element().getAttribute("id"),
			);
			expect(page.getByTestId("payload").element().textContent).toBe("7");
		});

		it("stops resolving a handle-A trigger after the root switches to handle B", async () => {
			const handleA = Dialog.createHandle<number>();
			const handleB = Dialog.createHandle<number>();
			const consoleWarn = vi.spyOn(console, "warn").mockImplementation(() => {});

			try {
				await render(DialogDetachedRootSwitch, { handleA, handleB });
				const aTrigger = page.getByRole("button", { name: "A trigger", exact: true }).element();

				// Positive control: while the root is on handle A, opening by the A-trigger's id associates it.
				handleA.open("a");
				await settle();
				await vi.waitFor(() => {
					expect(page.getByRole("dialog").element()).toBeVisible();
				});
				expect(aTrigger).toHaveAttribute("aria-expanded", "true");
				handleA.close();
				await settle();
				await vi.waitFor(() => {
					expect(page.getByRole("dialog").query()).toBe(null);
				});

				// The A-trigger stays mounted on handle A; only the root moves to handle B.
				await userEvent.click(
					page.getByRole("button", { name: "Switch root to B", exact: true }).element(),
				);

				// Handle B's root must no longer resolve the handle-A trigger: the trigger followed its own
				// handle's store off the root's store, so open-by-id finds nothing and warns.
				consoleWarn.mockClear();
				handleB.open("a");
				await settle();
				await vi.waitFor(() => {
					expect(page.getByRole("dialog").element()).toBeVisible();
				});
				expect(aTrigger).toHaveAttribute("aria-expanded", "false");
				expect(
					consoleWarn.mock.calls.some(
						([message]) => typeof message === "string" && message.includes("No trigger found"),
					),
				).toBe(true);
			} finally {
				consoleWarn.mockRestore();
			}
		});

		it("does not associate the only rendered trigger when opened with a payload", async () => {
			const dialog = Dialog.createHandle<string>();
			await render(DialogDetachedProgrammaticPayload, { handle: dialog });

			const trigger = page.getByRole("button", { name: "Trigger", exact: true }).element();

			dialog.openWithPayload("from openWithPayload");
			await settle();
			await vi.waitFor(() => {
				expect(page.getByRole("dialog").query()).not.toBe(null);
			});

			expect(page.getByTestId("content").element().textContent).toBe("from openWithPayload");
			expect(trigger).toHaveAttribute("aria-expanded", "false");
			expect(trigger).not.toHaveAttribute("aria-controls");
			expect(trigger).not.toHaveAttribute("data-popup-open");

			dialog.close();
			await settle();
			await vi.waitFor(() => {
				expect(page.getByRole("dialog").query()).toBe(null);
			});

			// Opening through the trigger afterwards still associates it and forwards its payload.
			await userEvent.click(trigger);
			await vi.waitFor(() => {
				expect(page.getByRole("dialog").query()).not.toBe(null);
			});
			expect(page.getByTestId("content").element().textContent).toBe("from trigger");
			expect(trigger).toHaveAttribute("aria-expanded", "true");
			expect(trigger.getAttribute("aria-controls")).toBe(
				page.getByRole("dialog").element().getAttribute("id"),
			);
		});

		it("does not let a trigger that mounts while open replace the programmatic payload", async () => {
			const dialog = Dialog.createHandle<string>();

			const screen = await render(DialogDetachedProgrammaticPayload, {
				handle: dialog,
				showTrigger: false,
			});

			dialog.openWithPayload("from openWithPayload");
			await settle();
			await vi.waitFor(() => {
				expect(page.getByRole("dialog").query()).not.toBe(null);
			});
			expect(page.getByTestId("content").element().textContent).toBe("from openWithPayload");

			await screen.rerender({ showTrigger: true });

			expect(page.getByTestId("content").element().textContent).toBe("from openWithPayload");
			// The modal dialog hides the rest of the page from the accessibility tree.
			const trigger = page
				.getByRole("button", { name: "Trigger", exact: true, includeHidden: true })
				.element();
			expect(trigger).toHaveAttribute("aria-expanded", "false");
			expect(trigger).not.toHaveAttribute("aria-controls");
		});

		it("keeps the programmatic payload when a controlled dialog declines a close request", async () => {
			const dialog = Dialog.createHandle<string>();

			const screen = await render(DialogDetachedProgrammaticPayload, {
				handle: dialog,
				showTrigger: false,
				declineClose: true,
			});

			dialog.openWithPayload("from openWithPayload");
			await settle();
			await vi.waitFor(() => {
				expect(page.getByRole("dialog").query()).not.toBe(null);
			});

			// The close request is declined, so the dialog stays open without a trigger.
			dialog.close();
			await settle();
			expect(page.getByRole("dialog").query()).not.toBe(null);
			expect(dialog.isOpen).toBe(true);

			await screen.rerender({ showTrigger: true });

			expect(page.getByTestId("content").element().textContent).toBe("from openWithPayload");
			const trigger = page
				.getByRole("button", { name: "Trigger", exact: true, includeHidden: true })
				.element();
			expect(trigger).toHaveAttribute("aria-expanded", "false");
			expect(trigger).not.toHaveAttribute("aria-controls");
		});
	});
});
