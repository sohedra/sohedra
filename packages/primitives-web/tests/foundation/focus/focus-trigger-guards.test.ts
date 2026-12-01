// The focus guards around a popover's trigger: none around a hover-opened popover's; Tab out of a
// non-modal popover lands where Tab goes in the page as it is when the popup closes; inside a
// modal dialog, it stays in the dialog's focus trap.
import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import FocusPopover from "./fixtures/focus-popover.svelte";
import FocusTriggerGuardsDialog from "./fixtures/focus-trigger-guards-dialog.svelte";
import FocusTriggerGuardsPopover from "./fixtures/focus-trigger-guards-popover.svelte";

const GUARD = "data-sohedra-focus-guard";

describe("the trigger of a hover-opened popover", () => {
	async function setup() {
		const onOpenChange = vi.fn();
		const screen = await render(FocusPopover, {
			rootProps: { onOpenChange },
			triggerProps: { openOnHover: true, delay: 0 },
			before: true,
			after: true,
		});
		const trigger = screen.getByTestId("anchor");
		const popup = screen.getByTestId("popup");
		await userEvent.hover(trigger);
		await expect.poll(() => popup.query()).not.toBe(null);
		expect(onOpenChange.mock.lastCall?.[1].reason).toBe(REASONS.triggerHover);
		onOpenChange.mockClear();
		return { screen, trigger, popup, onOpenChange };
	}

	it("lets Tab go from the trigger to the element after it", async () => {
		const { screen, trigger, popup } = await setup();
		trigger.element().focus();

		await userEvent.tab();

		await expect.element(screen.getByTestId("after")).toHaveFocus();
		expect(popup.query()).not.toBe(null);
	});

	it("lets Shift+Tab go from the element after the trigger onto the trigger", async () => {
		const { screen, trigger, popup } = await setup();
		screen.getByTestId("after").element().focus();

		await userEvent.tab({ shift: true });

		await expect.element(trigger).toHaveFocus();
		expect(popup.query()).not.toBe(null);
	});

	it("lets Shift+Tab go from the trigger to the element before it, and stays open", async () => {
		const { screen, trigger, popup, onOpenChange } = await setup();
		trigger.element().focus();

		await userEvent.tab({ shift: true });

		await expect.element(screen.getByTestId("before")).toHaveFocus();
		// The pointer still holds it open: only its leaving closes a hover-opened popover.
		expect(popup.query()).not.toBe(null);
		expect(onOpenChange).not.toHaveBeenCalled();
	});

	it("renders no focus guards around the trigger", async () => {
		const { trigger } = await setup();
		const element = trigger.element();

		expect(element.previousElementSibling?.hasAttribute(GUARD)).not.toBe(true);
		expect(element.nextElementSibling?.hasAttribute(GUARD)).not.toBe(true);
	});

	it("carries Tab into the popup again once a click holds the popover open", async () => {
		const { screen, trigger } = await setup();
		const child = screen.getByTestId("child");
		// A click right after the hover-open keeps the popover open and gives it focus management.
		await userEvent.click(trigger);
		await expect.element(child).toHaveFocus();
		trigger.element().focus();

		await userEvent.tab();

		await expect.element(child).toHaveFocus();
	});
});

// The guards outlive `open` by a microtask only while exit animations run.
describe("the trigger of a non-modal popover", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
	});

	async function openPopup() {
		const trigger = page.getByRole("button", { name: "Toggle" }).element();
		await userEvent.click(trigger);
		await expect.element(page.getByTestId("inside")).toHaveFocus();
		return trigger;
	}

	describe.each(["forward", "backward"] as const)("tabbing %s", (direction) => {
		/** Puts focus on the element the coming Tab leaves from. */
		function focusTabOrigin(trigger: Element) {
			const origin = direction === "backward" ? trigger : page.getByTestId("inside").element();
			(origin as HTMLElement).focus();
		}

		it.each([
			["ref", 0],
			["function", 0],
			["ref", -1],
			["function", -1],
		] as const)(
			"preserves the tab destination after the exit transition with finalFocus as a %s and trigger tabIndex=%s",
			async (finalFocusType, tabIndex) => {
				await render(FocusTriggerGuardsPopover, {
					scenario: "final-focus",
					tabindex: tabIndex,
					finalFocusType,
				});

				const trigger = await openPopup();
				if (direction === "backward") {
					await userEvent.tab({ shift: true });
				} else {
					focusTabOrigin(trigger);
				}

				expect(
					direction === "backward" ? trigger : page.getByTestId("inside").element(),
				).toHaveFocus();
				expect(trigger).toHaveAttribute("aria-expanded", "true");

				await userEvent.tab({ shift: direction === "backward" });

				const destination = page
					.getByTestId(direction === "backward" ? "before" : "after")
					.element();
				expect(destination).toHaveFocus();
				await vi.waitFor(() => {
					expect(page.getByTestId("popup").query()).toBe(null);
				});
				expect(destination).toHaveFocus();
				expect(trigger).toHaveAttribute("tabindex", String(tabIndex));
			},
		);

		it.each(["disabled", "tabIndex", "hidden", "removed", "inserted", "reordered"] as const)(
			"uses the current tab order when an adjacent control is %s during close",
			async (change) => {
				await render(FocusTriggerGuardsPopover, { scenario: "adjacent", direction, change });
				focusTabOrigin(await openPopup());
				await userEvent.tab({ shift: direction === "backward" });

				expect(page.getByTestId("target").element()).toHaveFocus();
				await vi.waitFor(() => {
					expect(page.getByTestId("popup").query()).toBe(null);
				});
				expect(page.getByTestId("target").element()).toHaveFocus();
			},
		);
	});
});

describe("the trigger of a popover inside a modal dialog", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
	});

	describe.each(["forward", "backward"] as const)("tabbing %s", (direction) => {
		it("preserves the surrounding modal dialog focus trap", async () => {
			await render(FocusTriggerGuardsDialog, { direction });

			const destination = page.getByRole("button", { name: "Inside dialog" });
			await expect.element(destination).toHaveFocus();

			const trigger = page.getByRole("button", { name: "Toggle" });
			await userEvent.click(trigger);
			await expect.element(page.getByTestId("inside")).toHaveFocus();
			// Focus where the coming Tab leaves from.
			(direction === "backward" ? trigger : page.getByTestId("inside")).element().focus();
			await userEvent.tab({ shift: direction === "backward" });

			await vi.waitFor(() => {
				expect(page.getByTestId("popup").query()).toBe(null);
			});
			await vi.waitFor(() => {
				expect(destination.element()).toHaveFocus();
			});
		});
	});
});
