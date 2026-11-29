// The focus guards around a popover's trigger: a hover-opened popover's trigger renders none, so
// Tab follows the document's order instead of stopping on an invisible guard; and inside a modal
// dialog, leaving the popover by Tab stays in the dialog's focus trap.
import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import FocusPopover from "./fixtures/focus-popover.svelte";
import FocusTriggerGuardsDialog from "./fixtures/focus-trigger-guards-dialog.svelte";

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
