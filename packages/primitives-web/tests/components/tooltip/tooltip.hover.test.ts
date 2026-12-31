// Tooltip's hover opening over time: the delays, touch, an unmounting trigger, the trip onto a
// hoverable popup, a delay group, and an app closing it. Real pointer under fake timers; the DOM is
// read with a plain `expect` after `settle()`, since `expect.element` advances fake time.
import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { TOOLTIP_OPEN_DELAY as OPEN_DELAY } from "@sohedra/primitives-core/tooltip";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { away, fakeHover, fakeLeave } from "../../kit/kit-hover.js";
import { rest, useFakeTime } from "../../kit/kit-time.js";
import TooltipDemo from "./fixtures/tooltip-demo.svelte";
import TooltipHoverable from "./fixtures/tooltip-hoverable.svelte";
import TooltipSpacedTriggers from "./fixtures/tooltip-spaced-triggers.svelte";

const content = () => page.getByText("Content", { exact: true }).query();
const trigger = () => page.getByRole("button", { name: "Toggle" }).element();

describe("Tooltip.Trigger on hover", () => {
	useFakeTime();

	describe.each([
		{ name: "contained triggers", variant: "contained" as const },
		{ name: "detached triggers", variant: "detached" as const },
		{ name: "multiple detached triggers", variant: "multiple" as const },
	])("with $name", ({ variant }) => {
		it("opens when the trigger is hovered", async () => {
			await render(TooltipDemo, { variant });

			await userEvent.hover(trigger());

			await rest(OPEN_DELAY);

			expect(content()).not.toBe(null);
		});

		it("does not open when a touch pointer hovers the trigger", async () => {
			await render(TooltipDemo, { variant });

			// No browser here emulates a touch pointer: its events are dispatched with their type.
			dispatch(trigger(), "pointerdown", { pointerType: "touch" });
			dispatch(trigger(), "mouseenter");
			dispatch(trigger(), "mousemove");

			await rest(OPEN_DELAY);

			expect(content()).toBe(null);
		});

		it("opens on hover and closes on leave", async () => {
			await render(TooltipDemo, { variant, triggerProps: { delay: 0 } });
			const hovered = page.getByTestId("trigger").element();

			await userEvent.hover(hovered);
			await rest(0);
			expect(content()).not.toBe(null);
			expect(hovered).toHaveAttribute("data-popup-open");

			await away();
			expect(content()).toBe(null);
		});

		it("closes when the pointer leaves the trigger", async () => {
			await render(TooltipDemo, { variant });

			await userEvent.hover(trigger());
			await rest(OPEN_DELAY);

			await away();

			expect(content()).toBe(null);
		});

		describe("prop: delay", () => {
			it("opens after the rest delay", async () => {
				await render(TooltipDemo, { variant, triggerProps: { delay: 100 } });

				// Fake time: the pointer arrives at the start of the delay.
				fakeHover(trigger());
				await settle();

				expect(content()).toBe(null);

				await rest(100);

				expect(content()).not.toBe(null);
			});
		});

		describe("prop: closeDelay", () => {
			it("closes after the close delay", async () => {
				await render(TooltipDemo, { variant, triggerProps: { closeDelay: 100 } });

				await userEvent.hover(trigger());
				await rest(OPEN_DELAY);

				expect(content()).not.toBe(null);

				// Fake time: the pointer leaves at the start of the close delay.
				fakeLeave(trigger());
				await settle();

				expect(content()).not.toBe(null);

				await rest(100);

				expect(content()).toBe(null);
			});
		});
	});

	it.each([
		{ name: "contained", variant: "contained" as const },
		{ name: "detached", variant: "detached" as const },
	])("does not open once the hovered $name trigger has unmounted", async ({ variant }) => {
		const screen = await render(TooltipDemo, { variant });

		await userEvent.hover(trigger());
		await rest(1);

		await screen.rerender({ showTrigger: false });
		await rest(OPEN_DELAY);

		expect(content()).toBe(null);
	});

	it("opens 600 ms after the pointer rests on the trigger and closes at once on leave", async () => {
		await render(TooltipDemo);

		// Fake time: the case counts the default delay to the millisecond.
		fakeHover(page.getByTestId("trigger").element());
		await rest(599);

		expect(content()).toBe(null);

		await rest(1);

		expect(content()).not.toBe(null);

		fakeLeave(page.getByTestId("trigger").element());
		await settle();

		expect(content()).toBe(null);
	});

	describe("when the app closes a hover-opened tooltip", () => {
		it("stays closed while the pointer rests on the trigger, and opens after it leaves and returns", async () => {
			const onOpenChange = vi.fn();
			const screen = await render(TooltipDemo, {
				triggerProps: { delay: 100 },
				rootProps: { onOpenChange },
			});

			// Fake time: the moves below land between the delay's ends.
			fakeHover(trigger());
			await rest(100);
			expect(page.getByTestId("popup").query()).not.toBe(null);

			await screen.rerender({ open: false });
			await settle();
			expect(page.getByTestId("popup").query()).toBe(null);
			onOpenChange.mockClear();

			// The pointer never left: moves over the trigger, without a new enter, don't reopen it.
			dispatch(trigger(), "mousemove", { movementX: 10, movementY: 10 });
			await rest(100);
			dispatch(trigger(), "mousemove", { movementX: 20, movementY: 20 });
			await rest(100);
			expect(page.getByTestId("popup").query()).toBe(null);
			expect(onOpenChange).not.toHaveBeenCalled();

			fakeLeave(trigger());
			fakeHover(trigger());
			await rest(100);
			expect(page.getByTestId("popup").query()).not.toBe(null);
			expect(onOpenChange.mock.lastCall?.[0]).toBe(true);
			expect(onOpenChange.mock.lastCall?.[1].reason).toBe(REASONS.triggerHover);
		});
	});
});

describe("Tooltip.Popup on hover", () => {
	/** The center of `element`, as a mouse event's coordinates. */
	function center(element: Element) {
		const rect = element.getBoundingClientRect();
		return { clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2 };
	}

	/** Opens the tooltip with the real pointer and waits until its popup is placed. */
	async function openByHover() {
		const hovered = page.getByRole("button", { name: "Trigger" }).element();
		await userEvent.hover(hovered);
		const popup = await page.getByTestId("popup").findElement();
		await expect.element(page.getByTestId("positioner")).toHaveAttribute("data-side", "bottom");
		return { trigger: hovered, popup };
	}

	// The pointer's trip is sent as events: a real move from the trigger to the popup crosses the
	// gap between them, which is the case under test, in no fixed number of steps.
	it("survives the trip from the trigger to the popup, then closes after leaving it", async () => {
		await render(TooltipHoverable);

		const { trigger: hovered, popup } = await openByHover();

		dispatch(hovered, "mouseleave", center(popup));
		dispatch(popup, "mouseenter");
		await settle();

		expect(page.getByTestId("popup").query()).not.toBe(null);

		dispatch(popup, "mouseleave", {
			relatedTarget: document.body,
			...center(page.getByRole("button", { name: "Outside" }).element()),
		});

		await expect.poll(() => page.getByTestId("popup").query()).toBe(null);
	});

	it("closes on that same trip when `disableHoverablePopup` is set", async () => {
		await render(TooltipHoverable, { disableHoverablePopup: true });

		const { trigger: hovered, popup } = await openByHover();

		dispatch(hovered, "mouseleave", center(popup));
		dispatch(popup, "mouseenter");
		await settle();

		expect(page.getByTestId("popup").query()).toBe(null);
	});
});

describe("Tooltip.Trigger in a delay group", () => {
	it("keeps the tooltip open when moving across spaced triggers without a closeDelay", async () => {
		await render(TooltipSpacedTriggers);

		const [trigger1, trigger2, trigger3] = page.getByRole("button").elements() as [
			HTMLElement,
			HTMLElement,
			HTMLElement,
		];

		await userEvent.hover(trigger1);
		await expect.element(page.getByTestId("popup")).toBeVisible();

		await userEvent.hover(trigger2);
		await expect.element(page.getByTestId("popup")).toBeVisible();

		// The pointer leaves the trigger into the gap above the triggers, then goes on.
		dispatch(trigger2, "mouseleave", { relatedTarget: document.body, clientX: 120, clientY: 0 });
		await userEvent.hover(trigger3);

		await expect.element(page.getByTestId("popup")).toBeVisible();

		dispatch(document.body, "mousemove", { clientX: 300, clientY: 0 });

		await expect.element(page.getByTestId("popup")).toBeVisible();
	});
});
