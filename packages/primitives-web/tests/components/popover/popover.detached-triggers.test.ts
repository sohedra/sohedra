// Popover's triggers outside the Root, on a handle: opening from a mount effect, registration when
// a trigger's element changes, the active trigger's press state and focus guards, and the
// `instant` state when the popup moves between triggers.
import { HANDLE_STORE } from "@sohedra/primitives-core/foundation/popup";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { commands, type Locator, page, userEvent } from "vitest/browser";

import { Popover } from "#lib/components/popover/index.js";
import type { PopoverPopupState } from "#lib/components/popover/popover-types.js";

import { dispatch } from "../../kit/kit-events.js";
import PopoverDemo from "./fixtures/popover-demo.svelte";
import PopoverInstantHover from "./fixtures/popover-instant-hover.svelte";
import PopoverOpenOnMount from "./fixtures/popover-open-on-mount.svelte";
import PopoverRemountedTree from "./fixtures/popover-remounted-tree.svelte";
import PopoverRenderTriggers from "./fixtures/popover-render-triggers.svelte";
import PopoverSwappedTrigger from "./fixtures/popover-swapped-trigger.svelte";
import PopoverTriggerRef from "./fixtures/popover-trigger-ref.svelte";

const popup = () => page.getByTestId("popup");

describe("Popover.Root with detached triggers", () => {
	it("opens by trigger from a descendant layout effect on initial mount", async () => {
		const handle = Popover.createHandle();
		const consoleWarn = vi.spyOn(console, "warn").mockImplementation(() => {});

		await render(PopoverOpenOnMount, { handle });

		const detachedWarned = consoleWarn.mock.calls.some(
			([message]) =>
				typeof message === "string" && message.includes("no root using this handle is mounted"),
		);
		consoleWarn.mockRestore();

		expect(detachedWarned).toBe(false);
		expect(handle.isOpen).toBe(true);
		await expect
			.element(page.getByRole("button", { name: "Trigger" }))
			.toHaveAttribute("aria-expanded", "true");
	});

	it("hands off hover between detached triggers when the rendered component retains a stale ref", async () => {
		const handle = Popover.createHandle<number>();
		const fallbackStore = handle[HANDLE_STORE];

		await render(PopoverRenderTriggers, { handle });

		expect(fallbackStore.popup.triggers.size).toBe(0);
		expect(handle[HANDLE_STORE].popup.triggers.size).toBe(2);

		await userEvent.hover(page.getByRole("button", { name: "Trigger 1" }));
		await expect.element(popup()).toHaveTextContent("1");

		await userEvent.hover(page.getByRole("button", { name: "Trigger 2" }));
		await expect.element(popup()).toHaveTextContent("2");
	});

	it("keeps registration on the attached store when a stale-ref component swaps its host node", async () => {
		const handle = Popover.createHandle<number>();
		const fallbackStore = handle[HANDLE_STORE];

		await render(PopoverSwappedTrigger, { handle });

		const initialTrigger = page.getByRole("button", { name: "Trigger" }).element();
		expect(fallbackStore.popup.triggers.size).toBe(0);
		expect(handle[HANDLE_STORE].popup.triggers.getById("trigger")).toBe(initialTrigger);

		// Replacing the element re-attaches the trigger's ref after the migration.
		await userEvent.click(page.getByRole("button", { name: "Swap node" }));

		const swappedTrigger = page.getByRole("button", { name: "Trigger" }).element();
		// Guards the setup: without a real element swap the rest of the test proves nothing.
		expect(swappedTrigger).not.toBe(initialTrigger);
		expect(initialTrigger.isConnected).toBe(false);
		expect(fallbackStore.popup.triggers.size).toBe(0);
		expect(handle[HANDLE_STORE].popup.triggers.getById("trigger")).toBe(swappedTrigger);

		// `open()` searches attached stores first, so a registration left on the wrong store would
		// anchor the popup to the removed node.
		handle.open("trigger");

		await expect.element(popup()).toBeVisible();
		expect(handle[HANDLE_STORE].popup.activeTriggerElement).toBe(swappedTrigger);
	});

	it("does not detach the consumer ref when the handle attaches to a root", async () => {
		const handle = Popover.createHandle();
		const refCalls: (Element | null)[] = [];

		await render(PopoverTriggerRef, {
			handle,
			onRef: (element: HTMLElement | null) => {
				refCalls.push(element);
			},
		});

		expect(handle[HANDLE_STORE].popup.triggers.getById("trigger")).toBe(
			page.getByRole("button", { name: "Trigger" }).element(),
		);
		// Migrating from the fallback store to the root's store must not churn the bound ref, which
		// would hand the consumer a spurious `null` and back.
		expect(refCalls).toEqual([page.getByRole("button", { name: "Trigger" }).element()]);
	});

	describe("with three triggers", () => {
		async function renderPopover(props: Record<string, unknown> = {}) {
			await render(PopoverDemo, {
				variant: "detached",
				triggers: ["Trigger 1", "Trigger 2", "Trigger 3"],
				...props,
			});
			return {
				trigger: page.getByRole("button", { name: "Trigger 1" }),
				trigger2: page.getByRole("button", { name: "Trigger 2" }),
			};
		}

		async function expectOpenedBy(trigger: Locator) {
			await expect.element(page.getByRole("dialog")).toBeInTheDocument();
			await expect.element(trigger).toHaveAttribute("aria-expanded", "true");
		}

		async function expectClosed(trigger: Locator) {
			await expect.poll(() => page.getByRole("dialog").query()).toBe(null);
			await expect.element(trigger).toHaveAttribute("aria-expanded", "false");
		}

		it("opens and closes on a click, again and again", async () => {
			const { trigger } = await renderPopover();

			async function openAndClose() {
				await userEvent.click(trigger);
				await expectOpenedBy(trigger);
				await userEvent.click(trigger);
				await expectClosed(trigger);
			}

			await openAndClose();
			await openAndClose();
		});

		it("opens and closes on a touch press, again and again", async () => {
			const { trigger } = await renderPopover();

			// No browser here emulates a touch pointer: the tap is dispatched with its pointer type.
			function tap() {
				const element = trigger.element();
				dispatch(element, "pointerdown", { pointerType: "touch", isPrimary: true });
				dispatch(element, "pointerup", { pointerType: "touch", isPrimary: true });
				dispatch(element, "click", { detail: 1 });
			}

			async function openAndClose() {
				tap();
				await expectOpenedBy(trigger);
				tap();
				await expectClosed(trigger);
			}

			await openAndClose();
			await openAndClose();
		});

		it("opens and closes a modal popup from Popover.Close, again and again", async () => {
			const { trigger } = await renderPopover({ rootProps: { modal: true }, close: "Close" });

			async function openAndClose() {
				await userEvent.click(trigger);
				await expectOpenedBy(trigger);
				await userEvent.click(page.getByRole("button", { name: "Close" }));
				await expectClosed(trigger);
			}

			await openAndClose();
			await openAndClose();
		});

		it("moves the press state and the focus guards when the popup moves to another trigger", async () => {
			const { trigger, trigger2 } = await renderPopover();

			await userEvent.click(trigger);
			await expectOpenedBy(trigger);
			await userEvent.click(trigger2);
			await expectOpenedBy(trigger2);
			await expect.element(trigger).toHaveAttribute("aria-expanded", "false");
			await expect.element(trigger).not.toHaveAttribute("data-pressed");
			await expect.element(trigger2).toHaveAttribute("data-pressed");
			expect(trigger.element().previousElementSibling).toBe(null);
			expect(trigger2.element().previousElementSibling).toHaveAttribute("data-sohedra-focus-guard");
			expect(trigger2.element().nextElementSibling).toHaveAttribute("data-sohedra-focus-guard");
			await userEvent.click(trigger2);
			await expectClosed(trigger2);
		});

		it("renders focus guards around the active detached trigger and reports it on close", async () => {
			const onOpenChange = vi.fn();
			await renderPopover({
				triggers: ["Trigger 1", "Trigger 2"],
				afterTriggers: "After",
				close: "Close",
				rootProps: { onOpenChange },
			});

			const trigger2 = page.getByRole("button", { name: "Trigger 2" }).element();

			await userEvent.click(trigger2);
			await expect.element(page.getByRole("dialog")).toBeVisible();
			expect(trigger2.previousElementSibling).toHaveAttribute("data-sohedra-focus-guard");
			expect(trigger2.nextElementSibling).toHaveAttribute("data-sohedra-focus-guard");

			await userEvent.click(page.getByRole("button", { name: "Close" }));
			await expect.poll(() => page.getByRole("dialog").query()).toBe(null);
			expect(trigger2.previousElementSibling).not.toHaveAttribute("data-sohedra-focus-guard");
			expect(trigger2.nextElementSibling).not.toHaveAttribute("data-sohedra-focus-guard");
			// Closing with Popover.Close reports the active trigger.
			expect(onOpenChange).toHaveBeenCalledTimes(2);
			expect(onOpenChange.mock.calls[1]![0]).toBe(false);
			expect(onOpenChange.mock.calls[1]![1].trigger).toBe(trigger2);
		});
	});

	it("keeps positioning correct when conditional triggers unmount and the tree remounts", async () => {
		await render(PopoverRemountedTree, { handle: Popover.createHandle() });

		const trigger0 = page.getByRole("button", { name: "Trigger 0" }).element();
		await vi.waitFor(() => {
			expect(
				Math.abs(
					page.getByTestId("positioner").element().getBoundingClientRect().left -
						trigger0.getBoundingClientRect().left,
				),
			).toBeLessThanOrEqual(1);
		});

		await userEvent.click(page.getByRole("button", { name: "Toggle" }));
		const trigger0After = page.getByRole("button", { name: "Trigger 0" }).element();
		await vi.waitFor(() => {
			expect(
				Math.abs(
					page.getByTestId("positioner").element().getBoundingClientRect().left -
						trigger0After.getBoundingClientRect().left,
				),
			).toBeLessThanOrEqual(1);
		});
	});

	describe("the trigger-change instant", () => {
		/** The real pointer leaves for the page's top-left corner, away from every popup. */
		const away = () => commands.parkPointer();

		/**
		 * Renders two detached hover triggers with real position and exit transitions and hands the
		 * popover from trigger 1 to trigger 2. `instantsWhileEnding` records each closing render's
		 * `instant`, the only way to see a stale value a later render clears.
		 */
		async function renderHoverDetachedTriggers({
			withClose = false,
		}: { withClose?: boolean } = {}) {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;

			const instantsWhileEnding: (string | undefined)[] = [];

			await render(PopoverInstantHover, {
				handle: Popover.createHandle<number>(),
				withClose,
				onRender: (state: PopoverPopupState) => {
					if (state.transitionStatus === "ending") {
						instantsWhileEnding.push(state.instant);
					}
				},
			});

			const trigger1 = page.getByRole("button", { name: "Trigger 1" });
			const trigger2 = page.getByRole("button", { name: "Trigger 2" });

			await userEvent.hover(trigger1);
			await expect.poll(() => page.getByTestId("content").query()?.textContent).toBe("1");

			await userEvent.hover(trigger2);
			await expect.poll(() => page.getByTestId("content").query()?.textContent).toBe("2");

			await expect.element(popup()).toHaveAttribute("data-instant", "trigger-change");

			// The handoff itself legitimately renders `trigger-change` while closing the previous
			// trigger's popup. Only the close that follows matters.
			instantsWhileEnding.length = 0;

			return { trigger1, trigger2, instantsWhileEnding, popup: popup().element() };
		}

		it("does not apply the trigger-change instant to a hover close after switching triggers", async () => {
			const { popup: element, instantsWhileEnding } = await renderHoverDetachedTriggers();

			await away();
			await expect.element(element).toHaveAttribute("data-ending-style");

			expect(instantsWhileEnding).not.toContain("trigger-change");
		});

		it("does not apply the trigger-change instant to a non-hover close after switching triggers", async () => {
			const { popup: element, instantsWhileEnding } = await renderHoverDetachedTriggers({
				withClose: true,
			});

			await userEvent.click(page.getByRole("button", { name: "Close" }));
			await expect.element(element).toHaveAttribute("data-ending-style");

			expect(instantsWhileEnding).not.toContain("trigger-change");
		});

		it("does not apply the trigger-change instant after switching back to the original trigger", async () => {
			const { trigger1, instantsWhileEnding } = await renderHoverDetachedTriggers();

			await userEvent.hover(trigger1);
			await expect.poll(() => page.getByTestId("content").query()?.textContent).toBe("1");
			await expect.element(popup()).toHaveAttribute("data-instant", "trigger-change");
			instantsWhileEnding.length = 0;

			await away();
			await expect.element(popup()).toHaveAttribute("data-ending-style");

			expect(instantsWhileEnding).not.toContain("trigger-change");
		});
	});
});
