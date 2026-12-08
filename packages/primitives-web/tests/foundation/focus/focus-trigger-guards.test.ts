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
	async function setup(triggerProps: { tabindex?: number } = {}) {
		const onOpenChange = vi.fn();
		const screen = await render(FocusPopover, {
			rootProps: { onOpenChange },
			triggerProps: { openOnHover: true, delay: 0, ...triggerProps },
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

	it.each([
		{ tabindex: 0, result: "onto the trigger", destination: "anchor" },
		{ tabindex: -1, result: "past a trigger out of the tab order", destination: "after" },
	])(
		"lets Tab go from the element before the trigger $result",
		async ({ tabindex, destination }) => {
			const { screen, popup } = await setup({ tabindex });
			screen.getByTestId("before").element().focus();

			await userEvent.tab();

			await expect.element(screen.getByTestId(destination)).toHaveFocus();
			expect(popup.query()).not.toBe(null);
		},
	);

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

	// The closing popup is inert and focus is back on its trigger as the close starts, so Tab moves
	// on from the trigger; the guards after the trigger are gone by then.
	it("moves focus past the trigger when Tab is pressed during the exit animation", async () => {
		await render(FocusTriggerGuardsPopover, { scenario: "exit", tabindex: 0 });
		await openPopup();
		await userEvent.keyboard("{Escape}");
		await expect.element(page.getByTestId("popup")).toHaveAttribute("data-ending-style");

		await userEvent.tab();

		const after = page.getByTestId("after").element();
		expect(after).toHaveFocus();
		await vi.waitFor(() => {
			expect(page.getByTestId("popup").query()).toBe(null);
		});
		expect(after).toHaveFocus();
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

// Opened by the app, a popover with two triggers has no trigger that owns it, so no guards render
// around either: Tab out of the popup goes on through the guards around its portal.
describe("a non-modal popover the app opened, with no trigger that owns it", () => {
	async function setup() {
		const screen = await render(FocusPopover, {
			controlled: true,
			secondTrigger: true,
			before: true,
			after: true,
		});
		await userEvent.click(screen.getByTestId("controlled-open"));
		await expect.element(screen.getByTestId("child")).toHaveFocus();
		// A trigger's guards are the ones without a side: the popup's and the portal's have one.
		expect(document.querySelectorAll(`[${GUARD}]:not([data-type])`)).toHaveLength(0);
		return screen;
	}

	it("lets Tab go on to the element after the popover's place in the page", async () => {
		const screen = await setup();

		await userEvent.tab();

		await expect.element(screen.getByTestId("controlled-open")).toHaveFocus();
	});

	it("lets Shift+Tab go back to the trigger before the popover's place in the page", async () => {
		const screen = await setup();

		await userEvent.tab({ shift: true });

		await expect.element(screen.getByTestId("second-anchor")).toHaveFocus();
	});
});
