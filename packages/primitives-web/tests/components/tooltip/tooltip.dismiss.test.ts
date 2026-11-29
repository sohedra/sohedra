// How Tooltip closes: Escape (and what it lets through to the page), a press on its trigger before
// and after the hover delay, beside a popover opened after it, and inside a popover. The cases
// timed against the hover delay run on fake clocks and read the DOM with a plain `expect`.
import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { TOOLTIP_OPEN_DELAY as OPEN_DELAY } from "@sohedra/primitives-core/tooltip";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { fakeHover } from "../../kit/kit-hover.js";
import { focusVisibly } from "../../kit/kit-keyboard.js";
import { rest, useFakeTime } from "../../kit/kit-time.js";
import TooltipDemo from "./fixtures/tooltip-demo.svelte";
import TooltipInPopover from "./fixtures/tooltip-in-popover.svelte";
import TooltipLayers from "./fixtures/tooltip-layers.svelte";

const content = () => page.getByText("Content", { exact: true }).query();
const trigger = () => page.getByRole("button", { name: "Toggle" }).element();

describe("Tooltip dismissal", () => {
	describe.each([
		{ name: "contained triggers", variant: "contained" as const },
		{ name: "detached triggers", variant: "detached" as const },
		{ name: "multiple detached triggers", variant: "multiple" as const },
	])("with $name", ({ variant }) => {
		describe("by Escape", () => {
			it("lets the Escape through to the page with allowPropagation(), still closing", async () => {
				const stopPropagationSpy = vi.spyOn(Event.prototype, "stopPropagation");

				await render(TooltipDemo, {
					variant,
					rootProps: {
						defaultOpen: true,
						onOpenChange: (nextOpen, eventDetails) => {
							if (!nextOpen && eventDetails.reason === REASONS.escapeKey) {
								eventDetails.allowPropagation();
							}
						},
					},
					triggerProps: { delay: 0 },
				});

				expect(content()).not.toBe(null);

				await userEvent.keyboard("{Escape}");

				await expect.poll(content).toBe(null);

				expect(stopPropagationSpy).toHaveBeenCalledTimes(0);
				stopPropagationSpy.mockRestore();
			});
		});

		describe("over the hover delay", () => {
			useFakeTime();

			it("closes when Escape is pressed", async () => {
				const onOpenChange = vi.fn();
				await render(TooltipDemo, {
					variant,
					rootProps: { defaultOpen: true, onOpenChange },
					triggerProps: { delay: 0 },
				});

				expect(content()).not.toBe(null);

				await userEvent.keyboard("{Escape}");
				await settle();

				expect(content()).toBe(null);
				expect(onOpenChange).toHaveBeenCalledWith(
					false,
					expect.objectContaining({ reason: REASONS.escapeKey }),
				);
			});

			// Fake time: the presses below land halfway through the delay, which a real input's own
			// time would move.
			it("does not open when the trigger was clicked before the delay passed", async () => {
				await render(TooltipDemo, { variant });

				fakeHover(trigger());
				await rest(OPEN_DELAY / 2);

				dispatch(trigger(), "click");
				await rest(OPEN_DELAY / 2);

				expect(content()).toBe(null);
			});

			it("does not open when the trigger receives pointerdown before the delay passed", async () => {
				await render(TooltipDemo, { variant });

				fakeHover(trigger());
				await rest(OPEN_DELAY / 2);

				dispatch(trigger(), "pointerdown", { pointerType: "mouse" });
				await rest(OPEN_DELAY / 2);

				expect(content()).toBe(null);
			});

			it("opens when the trigger was clicked before the delay passed and closeOnClick is false", async () => {
				await render(TooltipDemo, { variant, triggerProps: { closeOnClick: false } });

				fakeHover(trigger());
				await rest(OPEN_DELAY / 2);

				dispatch(trigger(), "click");
				await rest(OPEN_DELAY / 2);

				expect(content()).not.toBe(null);
			});

			it("closes when the trigger is clicked after the delay passed", async () => {
				await render(TooltipDemo, { variant });

				await userEvent.hover(trigger());
				await rest(OPEN_DELAY);

				expect(content()).not.toBe(null);

				await userEvent.click(trigger());
				await settle();

				expect(content()).toBe(null);
			});

			it("stays open when the trigger is clicked after the delay passed and closeOnClick is false", async () => {
				await render(TooltipDemo, { variant, triggerProps: { closeOnClick: false } });

				await userEvent.hover(trigger());
				await rest(OPEN_DELAY);

				expect(content()).not.toBe(null);

				await userEvent.click(trigger());
				await settle();

				expect(content()).not.toBe(null);
			});

			it("opens again on hover after the trigger is clicked closed", async () => {
				await render(TooltipDemo, { variant, triggerProps: { delay: 100 } });

				await userEvent.hover(trigger());
				await rest(100);

				expect(content()).not.toBe(null);

				await userEvent.click(trigger());
				await settle();

				expect(content()).toBe(null);

				// The mouse's events only, without a pointerenter, which a click-driven close can miss.
				dispatch(trigger(), "mouseenter");
				dispatch(trigger(), "mousemove", { movementX: 1, movementY: 1 });
				await rest(100);

				expect(content()).not.toBe(null);
			});
		});
	});

	describe("by a press on the trigger", () => {
		it("closes when its trigger is pressed", async () => {
			await render(TooltipDemo, { rootProps: { defaultOpen: true } });
			await expect.element(page.getByText("Content", { exact: true })).toBeInTheDocument();

			// A press with no click after it, which a real click would add.
			dispatch(trigger(), "pointerdown", { pointerType: "mouse" });

			expect(content()).not.toBeInTheDocument();
		});
	});

	describe("beside a popover opened after it", () => {
		it("leaves the tooltip open when an Escape on the page closes the popover", async () => {
			const screen = await render(TooltipLayers);
			await expect.element(page.getByTestId("tooltip")).toBeInTheDocument();
			await screen.rerender({ popoverOpen: true });
			await expect.element(page.getByTestId("popover")).toBeInTheDocument();
			if (document.activeElement instanceof HTMLElement) {
				document.activeElement.blur();
			}

			await userEvent.keyboard("{Escape}");

			await expect.element(page.getByTestId("popover")).not.toBeInTheDocument();
			await expect.element(page.getByTestId("tooltip")).toBeInTheDocument();
		});

		it("stays open on a press inside the popover", async () => {
			const screen = await render(TooltipLayers);
			await screen.rerender({ popoverOpen: true });
			await expect.element(page.getByTestId("popover")).toBeInTheDocument();

			await userEvent.click(page.getByRole("button", { name: "Inside" }));

			await expect.element(page.getByTestId("tooltip")).toBeInTheDocument();
			await expect.element(page.getByTestId("popover")).toBeInTheDocument();
		});
	});

	describe("inside a popover", () => {
		it("closes alone on Escape, leaving the popover open", async () => {
			const log = vi.fn();
			await render(TooltipInPopover, { log });

			focusVisibly(page.getByTestId("popover-trigger").element());
			await userEvent.keyboard("{Enter}");

			await expect
				.poll(() => page.getByText("More info", { exact: true }).query())
				.toBeInTheDocument();

			await userEvent.keyboard("{Escape}");

			await expect
				.poll(() => page.getByText("More info", { exact: true }).query())
				.not.toBeInTheDocument();
			expect(page.getByTestId("tooltip-trigger").element()).toBeInTheDocument();
			expect(log).toHaveBeenCalledWith(`tooltip false ${REASONS.escapeKey}`);
			expect(log).not.toHaveBeenCalledWith("popover false");
		});
	});

	describe("while closed and kept mounted", () => {
		// The Popup's dismissal handlers stay on its element while the tooltip is closed: each one
		// asks whether the tooltip is open first, so they do what no handler would. The closed popup
		// is hidden, so no input reaches it; the events are sent by script.
		it("reports no change for an Escape or a prevented press on the hidden popup", async () => {
			const onOpenChange = vi.fn();
			await render(TooltipDemo, {
				rootProps: { onOpenChange },
				portalProps: { keepMounted: true },
				triggerProps: { delay: 0 },
			});
			const popup = page.getByTestId("popup").element();

			dispatch(popup, "keydown", { key: "Escape" });
			const press = new PointerEvent("pointerdown", { bubbles: true, cancelable: true });
			press.preventDefault();
			dispatch(popup, press);
			await settle();

			expect(onOpenChange).not.toHaveBeenCalled();
		});

		it("still closes on the first press outside once open, after a prevented press while closed", async () => {
			const onOpenChange = vi.fn();
			const screen = await render(TooltipDemo, {
				rootProps: { onOpenChange },
				portalProps: { keepMounted: true },
				triggerProps: { delay: 0 },
			});
			const press = new PointerEvent("pointerdown", { bubbles: true, cancelable: true });
			press.preventDefault();
			dispatch(page.getByTestId("popup"), press);

			// Opened by the app, so neither the pointer's way to the press nor focus closes it first.
			await screen.rerender({ open: true });
			await expect.element(page.getByTestId("popup")).toHaveAttribute("data-open");
			await userEvent.click(document.body);

			await expect.element(page.getByTestId("popup")).not.toHaveAttribute("data-open");
			expect(onOpenChange).toHaveBeenLastCalledWith(
				false,
				expect.objectContaining({ reason: REASONS.outsidePress }),
			);
		});
	});
});
