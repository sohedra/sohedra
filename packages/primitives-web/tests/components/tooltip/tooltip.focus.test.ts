// Tooltip opening on its trigger's keyboard focus and closing on blur or Escape (not reopening when
// the window gets focus back), and inside a popover whose initial focus lands on the trigger.
// WebKit's Tab skips buttons, so a key press (for `:focus-visible`) and a script focus stand for it.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { settle } from "../../kit/kit-frames.js";
import { rest, useFakeTime } from "../../kit/kit-time.js";
import TooltipDemo from "./fixtures/tooltip-demo.svelte";
import TooltipInPopover from "./fixtures/tooltip-in-popover.svelte";

const content = () => page.getByText("Content", { exact: true }).query();

describe("Tooltip.Trigger on focus", () => {
	describe.each([
		{ name: "contained triggers", variant: "contained" as const },
		{ name: "detached triggers", variant: "detached" as const },
		{ name: "multiple detached triggers", variant: "multiple" as const },
	])("with $name", ({ variant }) => {
		useFakeTime();

		it("opens when the trigger is focused", async () => {
			await userEvent.keyboard("{Escape}");
			await render(TooltipDemo, { variant });

			(page.getByRole("button", { name: "Toggle" }).element() as HTMLElement).focus();
			await settle();

			expect(content()).not.toBe(null);
		});

		it("closes when the trigger is blurred", async () => {
			await userEvent.keyboard("{Escape}");
			await render(TooltipDemo, { variant });
			const trigger = page.getByRole("button", { name: "Toggle" }).element() as HTMLElement;

			trigger.focus();
			await rest(600);

			// A blur to nowhere: Tab would move focus to the next trigger, which keeps it open.
			trigger.blur();
			await rest(600);

			expect(content()).toBe(null);
		});
	});

	it("opens on keyboard focus and closes on Escape", async () => {
		await userEvent.keyboard("{Escape}");
		await render(TooltipDemo);

		(page.getByRole("button", { name: "Toggle" }).element() as HTMLElement).focus();
		await page.getByText("Content", { exact: true }).findElement();
		const positioner = page.getByTestId("positioner").element() as HTMLElement;
		await expect.poll(() => positioner.style.transform).toMatch(/translate/);
		expect(page.getByTestId("popup").element()).toHaveAttribute("data-instant", "focus");

		await userEvent.keyboard("{Escape}");
		await expect.poll(content).toBe(null);
	});

	it("marks the kept-mounted popup instant `dismiss` when Escape closes it", async () => {
		await userEvent.keyboard("{Escape}");
		await render(TooltipDemo, { triggerProps: { delay: 0 }, portalProps: { keepMounted: true } });

		(page.getByRole("button", { name: "Toggle" }).element() as HTMLElement).focus();
		await expect.element(page.getByTestId("popup")).toHaveAttribute("data-open");
		await userEvent.keyboard("{Escape}");

		await expect.element(page.getByTestId("popup")).not.toHaveAttribute("data-open");
		await expect.element(page.getByTestId("popup")).toHaveAttribute("data-instant", "dismiss");
	});

	it("stays closed when focus comes back to its trigger after the window lost it", async () => {
		await userEvent.keyboard("{Escape}");
		await render(TooltipDemo);
		const trigger = page.getByRole("button", { name: "Toggle" }).element() as HTMLElement;
		trigger.focus();
		await page.getByText("Content", { exact: true }).findElement();
		await userEvent.keyboard("{Escape}");
		await expect.poll(content).toBe(null);

		// Synthetic: leaving the window blurs the trigger, then the window, while the trigger stays
		// the active element; coming back focuses the window, then the trigger.
		trigger.dispatchEvent(new FocusEvent("blur"));
		window.dispatchEvent(new FocusEvent("blur"));
		window.dispatchEvent(new FocusEvent("focus"));
		trigger.dispatchEvent(new FocusEvent("focus"));
		await settle();

		expect(content()).toBe(null);
	});

	describe("inside a Popover opened with the keyboard", () => {
		// The transition status leaves `starting` in a frame, before the initial focus frame, so the
		// Popover's completion (which waits for `[data-starting-style]` to go) comes first.
		it("completes the Popover's opening before initial focus opens the Tooltip", async () => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
			const log: string[] = [];
			await render(TooltipInPopover, { log: (entry: string) => log.push(entry) });

			await userEvent.tab();
			await userEvent.keyboard("{Enter}");

			await expect.element(page.getByTestId("tooltip-trigger")).toHaveFocus();
			expect(document.activeElement).toBe(page.getByTestId("tooltip-trigger").element());
			await page.getByText("More info").findElement();
			expect(log).toEqual(["popover true", "popover complete true", "tooltip true trigger-focus"]);
		});
	});
});
