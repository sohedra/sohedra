// Tooltip.Trigger: its id, the error outside a Root, `data-popup-open` as the tooltip opens and
// closes, a rendered element with its own id, a trigger that opts back in under a disabled Root,
// one rendered as a Popover.Close or a disabled Toolbar.Button, and a hover on an app-held open.
import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { Tooltip } from "#lib/components/tooltip/index.js";

import { settle } from "../../kit/kit-frames.js";
import { away } from "../../kit/kit-hover.js";
import { rest, useFakeTime } from "../../kit/kit-time.js";
import TooltipDemo from "./fixtures/tooltip-demo.svelte";
import TooltipInPopover from "./fixtures/tooltip-in-popover.svelte";
import TooltipRenderedTrigger from "./fixtures/tooltip-rendered-trigger.svelte";
import TooltipToolbarButton from "./fixtures/tooltip-toolbar-button.svelte";

describe("Tooltip.Trigger", () => {
	it("throws a descriptive error when rendered without a root or a handle", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(render(Tooltip.Trigger as never)).rejects.toThrow(
				"Sohedra: <Tooltip.Trigger> must be placed within <Tooltip.Root> or given a handle.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	describe("prop: id", () => {
		it("keeps its generated id when `id` is undefined", async () => {
			await render(TooltipDemo, { triggerProps: { id: undefined } });

			await expect.element(page.getByRole("button", { name: "Toggle" })).toHaveAttribute("id");
		});
	});

	it("removes `data-popup-open` as soon as `open` becomes false", async () => {
		await render(TooltipDemo, {
			rootProps: {
				onOpenChange: (open, details) => {
					if (!open) {
						details.preventUnmountOnClose();
					}
				},
			},
			triggerProps: { delay: 0, closeDelay: 0 },
		});
		const trigger = page.getByTestId("trigger").element();

		await userEvent.hover(trigger);
		await settle();
		expect(trigger).toHaveAttribute("data-popup-open");
		expect(page.getByText("Content", { exact: true }).element()).not.toBe(null);

		await away();
		await settle();
		expect(trigger).not.toHaveAttribute("data-popup-open");
		expect(page.getByText("Content", { exact: true }).element()).not.toBe(null);
	});

	it("opens when the rendered trigger element has its own id", async () => {
		await render(TooltipRenderedTrigger);
		const trigger = page.getByTestId("trigger").element();
		expect(trigger).toHaveAttribute("id", "custom-button");

		await userEvent.hover(trigger);

		await expect.poll(() => page.getByTestId("popup").query()).not.toBe(null);
		expect(trigger).toHaveAttribute("data-popup-open");
	});

	describe.each(["contained", "detached"] as const)("of a disabled Root (%s)", (variant) => {
		/** The demo with the Root's and the trigger's `disabled`, and a spy on the open changes. */
		async function setup(rootDisabled: boolean, triggerDisabled: boolean | undefined) {
			const onOpenChange = vi.fn();
			await render(TooltipDemo, {
				variant,
				rootProps: { disabled: rootDisabled, onOpenChange },
				triggerProps: { disabled: triggerDisabled, delay: 0 },
			});
			return {
				trigger: page.getByRole("button", { name: "Toggle" }).element() as HTMLElement,
				onOpenChange,
			};
		}

		it("reports no open change when the trigger is hovered", async () => {
			const { trigger, onOpenChange } = await setup(true, false);
			await userEvent.hover(trigger);
			await settle();
			expect(page.getByText("Content", { exact: true }).query()).toBe(null);
			expect(onOpenChange).not.toHaveBeenCalled();
		});

		it("reports no open change when the trigger takes focus", async () => {
			const { onOpenChange } = await setup(true, false);
			await userEvent.tab();
			await settle();
			expect(page.getByText("Content", { exact: true }).query()).toBe(null);
			expect(onOpenChange).not.toHaveBeenCalled();
		});

		it("doesn't hide an enclosing tooltip's trigger from the pointer as an enabled one does", async () => {
			const { trigger } = await setup(true, false);
			// Only a trigger whose interactions run counts as a nested trigger.
			expect(trigger).not.toHaveAttribute("data-sohedra-tooltip-trigger");
		});

		it("marks the trigger disabled", async () => {
			const { trigger } = await setup(true, false);
			expect(trigger).toHaveAttribute("data-trigger-disabled");
		});

		it("still opens on hover when neither is disabled", async () => {
			const { trigger, onOpenChange } = await setup(false, false);
			await userEvent.hover(trigger);
			await settle();
			expect(page.getByText("Content", { exact: true }).query()).not.toBe(null);
			expect(onOpenChange).toHaveBeenCalledTimes(1);
			expect(onOpenChange.mock.lastCall?.[0]).toBe(true);
		});

		it("stays closed when only the trigger is disabled", async () => {
			const { trigger, onOpenChange } = await setup(false, true);
			await userEvent.hover(trigger);
			// A disabled button can't take focus by Tab; a script still focuses it.
			trigger.focus();
			await settle();
			expect(page.getByText("Content", { exact: true }).query()).toBe(null);
			expect(onOpenChange).not.toHaveBeenCalled();
		});
	});

	describe("rendered as a Popover.Close", () => {
		it("keeps the popover's trigger as the close's trigger", async () => {
			const handleOpenChange = vi.fn();
			await render(TooltipInPopover, { as: "close", onOpenChange: handleOpenChange });

			expect(page.getByText("Content", { exact: true }).query()).not.toBe(null);

			await userEvent.click(page.getByTestId("close"));

			await expect.poll(() => page.getByText("Content", { exact: true }).query()).toBe(null);
			expect(handleOpenChange.mock.calls[0]![0]).toBe(false);
			expect(handleOpenChange.mock.calls[0]![1].reason).toBe(REASONS.closePress);
			expect(handleOpenChange.mock.calls[0]![1].trigger?.id).toBe("trigger-1");
		});

		it("keeps the popover anchored to its trigger while it closes", async () => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
			await render(TooltipInPopover, { as: "close", detached: true });
			const positioner = page.getByTestId("positioner").element();
			await expect.element(page.getByTestId("positioner")).toBeVisible();
			await expect.poll(() => (positioner as HTMLElement).style.transform).toMatch(/translate/);
			const initialRect = positioner.getBoundingClientRect();

			await userEvent.click(page.getByRole("button", { name: "Close" }));

			await expect.element(page.getByTestId("popup")).toHaveAttribute("data-ending-style");

			const closingRect = positioner.getBoundingClientRect();
			expect(Math.abs(closingRect.x - initialRect.x)).toBeLessThanOrEqual(1);
			expect(Math.abs(closingRect.y - initialRect.y)).toBeLessThanOrEqual(1);
		});
	});

	it("opens on delayed hover when rendered as a disabled toolbar button", async () => {
		const screen = await render(TooltipToolbarButton);
		const trigger = screen.getByTestId("trigger");

		await expect.element(trigger).not.toHaveAttribute("disabled");
		await expect.element(trigger).toHaveAttribute("aria-disabled", "true");

		await userEvent.hover(trigger, { force: true });

		await vi.waitFor(() => {
			expect(page.getByTestId("popup").query()).not.toBe(null);
		});
	});
	describe("while the app holds the tooltip open with no trigger", () => {
		useFakeTime();

		it("requests no opening when its previously active trigger is hovered", async () => {
			const onOpenChange = vi.fn();
			await userEvent.keyboard("{Escape}");
			const screen = await render(TooltipDemo, {
				variant: "multiple",
				open: false,
				triggerProps: { delay: 50 },
				rootProps: { onOpenChange },
			});
			const trigger = page.getByRole("button", { name: "Toggle", exact: true });

			(trigger.element() as HTMLElement).focus();
			await settle();
			expect(page.getByTestId("popup").query()).not.toBe(null);
			(trigger.element() as HTMLElement).blur();
			await rest(0);
			expect(page.getByTestId("popup").query()).toBe(null);

			await screen.rerender({ open: true });
			await settle();
			expect(page.getByTestId("popup").query()).not.toBe(null);
			onOpenChange.mockClear();

			await userEvent.hover(trigger);
			await rest(100);

			expect(onOpenChange).not.toHaveBeenCalled();
		});
	});
});
