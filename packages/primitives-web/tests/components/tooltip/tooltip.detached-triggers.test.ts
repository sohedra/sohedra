// Tooltip with detached triggers beyond the shared suite: bystanders that don't re-render, triggers
// handing over, unmounting or disabled while open, and a migrating trigger. A focus opens a tooltip
// only while `:focus-visible`, so each case presses a key before it renders.
import { mount, unmount } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { Tooltip } from "#lib/components/tooltip/index.js";
import type { TooltipRootChangeEventDetails } from "#lib/components/tooltip/tooltip-types.js";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { away } from "../../kit/kit-hover.js";
import { focusVisibly } from "../../kit/kit-keyboard.js";
import TooltipDetachedCursorTracking from "./fixtures/tooltip-detached-cursor-tracking.svelte";
import TooltipDetachedDefaultOpenMigrate from "./fixtures/tooltip-detached-default-open-migrate.svelte";
import TooltipDetachedDisabledTrigger from "./fixtures/tooltip-detached-disabled-trigger.svelte";
import TooltipDetachedPayloadHandoff from "./fixtures/tooltip-detached-payload-handoff.svelte";
import TooltipDetachedThreeTriggers from "./fixtures/tooltip-detached-three-triggers.svelte";
import TooltipDetachedUnmountActive from "./fixtures/tooltip-detached-unmount-active.svelte";

describe("Tooltip with detached triggers", () => {
	beforeEach(async () => {
		await userEvent.keyboard("{Escape}");
	});

	// A MutationObserver on the bystander's element (Trigger 3): nothing of it changes while the
	// popup opens, closes or moves between the other triggers.
	describe("does not re-render inactive triggers", () => {
		const observers: MutationObserver[] = [];

		afterEach(() => {
			observers.splice(0).forEach((observer) => observer.disconnect());
		});

		/** Watches the bystander's element; `changes()` lists what changed on it so far. */
		function watchBystander(element: Element) {
			const records: MutationRecord[] = [];
			const observer = new MutationObserver((list) => records.push(...list));
			observer.observe(element, {
				attributes: true,
				characterData: true,
				childList: true,
				subtree: true,
			});
			observers.push(observer);
			return {
				changes() {
					records.push(...observer.takeRecords());
					return records.map((record) => record.attributeName ?? record.type);
				},
			};
		}

		async function renderTooltip() {
			const handle = Tooltip.createHandle();

			await render(TooltipDetachedThreeTriggers, { handle });

			return {
				handle,
				bystander: watchBystander(page.getByRole("button", { name: "Trigger 3" }).element()),
				trigger1: page.getByRole("button", { name: "Trigger 1" }).element(),
				trigger2: page.getByRole("button", { name: "Trigger 2" }).element(),
			};
		}

		async function expectOpenedBy(trigger: Element) {
			expect(await page.getByTestId("popup").findElement()).not.toBe(null);
			await vi.waitFor(() => {
				expect(trigger).toHaveAttribute("data-popup-open");
			});
		}

		async function expectClosed(trigger: Element) {
			await vi.waitFor(() => {
				expect(page.getByTestId("popup").query()).toBe(null);
			});
			expect(trigger).not.toHaveAttribute("data-popup-open");
		}

		it("when opened and closed imperatively", async () => {
			const { handle, bystander, trigger1 } = await renderTooltip();

			async function openAndClose() {
				handle.open("trigger-1");
				await settle();
				await expectOpenedBy(trigger1);
				handle.close();
				await settle();
				await expectClosed(trigger1);
			}

			await openAndClose();
			await openAndClose();
			expect(bystander.changes()).toEqual([]);
		});

		it("when the popup moves to another trigger", async () => {
			const { handle, bystander, trigger1, trigger2 } = await renderTooltip();

			handle.open("trigger-1");
			await settle();
			await expectOpenedBy(trigger1);
			handle.open("trigger-2");
			await settle();
			await expectOpenedBy(trigger2);
			expect(trigger1).not.toHaveAttribute("data-popup-open");
			handle.close();
			await settle();
			await expectClosed(trigger2);
			expect(bystander.changes()).toEqual([]);
		});

		it("when focus opens and closes the popup", async () => {
			const { bystander, trigger1 } = await renderTooltip();

			async function openAndClose() {
				trigger1.focus();
				await settle();
				await expectOpenedBy(trigger1);
				trigger1.blur();
				await settle();
				await expectClosed(trigger1);
			}

			await openAndClose();
			await openAndClose();
			expect(bystander.changes()).toEqual([]);
		});

		it("when hover opens and closes the popup", async () => {
			const { bystander, trigger1, trigger2 } = await renderTooltip();

			await userEvent.hover(trigger1);
			await expectOpenedBy(trigger1);
			await away();
			await userEvent.hover(trigger2);
			await expectOpenedBy(trigger2);
			await away();
			await expectClosed(trigger2);
			expect(bystander.changes()).toEqual([]);
		});

		it("sees the bystander change once it becomes the active trigger (control)", async () => {
			const { handle, bystander } = await renderTooltip();

			handle.open("trigger-3");
			await settle();
			await page.getByTestId("popup").findElement();
			await vi.waitFor(() => {
				expect(bystander.changes()).toContain("data-popup-open");
			});
			handle.close();
			await settle();
		});
	});

	it("closes a cursor-tracking tooltip when an inactive trigger is pressed", async () => {
		const handle = Tooltip.createHandle();

		await render(TooltipDetachedCursorTracking, { handle });

		handle.open("trigger-1");
		await settle();
		expect(await page.getByTestId("popup").findElement()).not.toBe(null);

		const trigger2 = page.getByRole("button", { name: "Trigger 2" }).element();
		dispatch(trigger2, "pointerdown", { pointerType: "touch" });
		await userEvent.click(trigger2);

		await vi.waitFor(() => {
			expect(page.getByTestId("popup").query()).toBe(null);
		});
	});

	describe("handle-backed root ownership", () => {
		it("keeps a default-open root open while a detached trigger migrates after the initial commit", async () => {
			const handle = Tooltip.createHandle();
			const onOpenChange = vi.fn();
			const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
			const container = document.createElement("div");
			document.body.appendChild(container);

			let isOpen = false;
			let popupIsOpen = false;
			let unexpectedErrors: unknown[][] = [];

			// Mounting outside act keeps the browser's native ordering of the queued microtasks.
			const app = mount(TooltipDetachedDefaultOpenMigrate, {
				target: container,
				props: { handle, onOpenChange },
			});
			try {
				await vi.waitFor(() => {
					expect(page.getByRole("button", { name: "Trigger" }).element()).toHaveAttribute(
						"data-popup-open",
					);
				});

				isOpen = handle.isOpen;
				popupIsOpen =
					document
						.querySelector('[data-testid="default-open-content"]')
						?.hasAttribute("data-open") ?? false;
			} finally {
				void unmount(app);
				container.remove();
				unexpectedErrors = consoleError.mock.calls;
				consoleError.mockRestore();
			}

			expect(unexpectedErrors).toEqual([]);
			expect(isOpen).toBe(true);
			expect(popupIsOpen).toBe(true);
			expect(onOpenChange).not.toHaveBeenCalled();
		});
	});

	describe("multiple triggers within Root", () => {
		it("hands off open state and payload to a trigger with its own DOM id while open", async () => {
			await render(TooltipDetachedPayloadHandoff);

			const trigger1 = page.getByRole("button", { name: "Trigger 1" }).element();
			const trigger2 = page.getByRole("button", { name: "Trigger 2" }).element();

			// Focus handoff keeps the popup open across the switch, so `open`/`triggerCount` do not change.
			focusVisibly(trigger1);
			await settle();
			expect(page.getByTestId("content").element().textContent).toBe("1");

			focusVisibly(trigger2);
			await settle();
			expect(trigger2).toHaveAttribute("data-popup-open");
			expect(page.getByTestId("content").element().textContent).toBe("2");
		});

		it("closes when the active trigger unmounts", async () => {
			const screen = await render(TooltipDetachedUnmountActive);

			expect(await page.getByTestId("content").findElement()).toHaveTextContent("1");

			screen.component.removeFirstTrigger();
			await settle();

			const trigger2 = page.getByRole("button", { name: "Trigger 2" }).element();

			await vi.waitFor(() => {
				expect(page.getByTestId("content").query()).toBe(null);
			});
			expect(page.getByRole("button", { name: "Trigger 1" }).query()).toBe(null);
			expect(trigger2).not.toHaveAttribute("data-popup-open");
		});

		it("stays open when the active trigger unmount close is canceled", async () => {
			const onOpenChange = vi.fn((nextOpen: boolean, details: TooltipRootChangeEventDetails) => {
				if (!nextOpen) {
					details.cancel();
				}
			});

			const screen = await render(TooltipDetachedUnmountActive, { onOpenChange });

			expect(await page.getByTestId("content").findElement()).toHaveTextContent("1");

			screen.component.removeFirstTrigger();
			await settle();

			const trigger2 = page.getByRole("button", { name: "Trigger 2" }).element();

			await vi.waitFor(() => {
				expect(onOpenChange).toHaveBeenCalledWith(
					false,
					expect.objectContaining({ reason: "none" }),
				);
			});
			expect(page.getByRole("button", { name: "Trigger 1" }).query()).toBe(null);
			expect(trigger2).not.toHaveAttribute("data-popup-open");
			expect(page.getByTestId("content").element()).toHaveTextContent("1");
		});
	});

	describe("multiple detached triggers", () => {
		it("closes when focusing a disabled trigger while another trigger is open", async () => {
			const testTooltip = Tooltip.createHandle<number>();
			await render(TooltipDetachedDisabledTrigger, { handle: testTooltip });

			const trigger1 = page.getByRole("button", { name: "Trigger 1" }).element();
			const trigger2 = page.getByRole("button", { name: "Trigger 2" }).element();

			focusVisibly(trigger1);
			await settle();
			expect(page.getByTestId("content").element().textContent).toBe("1");

			focusVisibly(trigger2);
			await settle();
			await vi.waitFor(() => {
				expect(page.getByTestId("content").query()).toBe(null);
			});
			expect(trigger2).not.toHaveAttribute("data-popup-open");
		});

		it("closes when the active detached trigger unmounts", async () => {
			const testTooltip = Tooltip.createHandle<number>();

			const screen = await render(TooltipDetachedUnmountActive, { handle: testTooltip });

			expect(await page.getByTestId("content").findElement()).toHaveTextContent("1");

			screen.component.removeFirstTrigger();
			await settle();

			const trigger2 = page.getByRole("button", { name: "Trigger 2" }).element();

			await vi.waitFor(() => {
				expect(page.getByTestId("content").query()).toBe(null);
			});
			expect(page.getByRole("button", { name: "Trigger 1" }).query()).toBe(null);
			expect(trigger2).not.toHaveAttribute("data-popup-open");
		});

		it("closes when hovering a disabled trigger while another trigger is open", async () => {
			const testTooltip = Tooltip.createHandle<number>();
			await render(TooltipDetachedDisabledTrigger, { handle: testTooltip, hover: true });

			const trigger1 = page.getByRole("button", { name: "Trigger 1" }).element();
			const trigger2 = page.getByRole("button", { name: "Trigger 2" }).element();

			await userEvent.hover(trigger1);
			await vi.waitFor(() => {
				expect(page.getByTestId("content").element().textContent).toBe("1");
			});

			await userEvent.hover(trigger2);
			await vi.waitFor(() => {
				expect(page.getByTestId("content").query()).toBe(null);
			});
			expect(trigger2).not.toHaveAttribute("data-popup-open");
		});

		it("switches to a rendered disabled button trigger when trigger hover is enabled", async () => {
			const testTooltip = Tooltip.createHandle<number>();
			await render(TooltipDetachedDisabledTrigger, {
				handle: testTooltip,
				hover: true,
				renderedButton: true,
			});

			const trigger1 = page.getByRole("button", { name: "Trigger 1" }).element();
			const trigger2 = page.getByRole("button", { name: "Trigger 2" }).element();

			await userEvent.hover(trigger1);
			await vi.waitFor(() => {
				expect(page.getByTestId("content").element().textContent).toBe("1");
			});

			await userEvent.hover(trigger2);
			await vi.waitFor(() => {
				expect(page.getByTestId("content").element().textContent).toBe("2");
			});
			await vi.waitFor(() => {
				expect(trigger2).toHaveAttribute("data-popup-open");
			});
		});
	});
});
