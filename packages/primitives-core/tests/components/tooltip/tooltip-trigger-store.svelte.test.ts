// TooltipTriggerStore: a nested trigger under the pointer closing a hover-opened tooltip and
// vetoing its hover, the reopen once the pointer comes back, and a press cancelling a pending open.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { TooltipDelayGroup, TooltipTriggerStore } from "../../../src/components/tooltip/index.js";
import { REASONS } from "../../../src/foundation/kernel/index.js";
import { changeDetails } from "../../kit/kit-details.js";
import { root, track } from "../../kit/kit-effects.svelte.js";
import { element, event } from "../../kit/kit-stand-ins.js";
import { createTooltip, TRIGGER_DATA } from "../../kit/kit-tooltip.svelte.js";

/** A trigger's store over a tooltip, with `openDelay` and `closeOnClick` the test may change. */
function setup(initial: { openDelay?: number; closeOnClick?: boolean; disabled?: boolean } = {}) {
	const { store: tooltip, scheduler } = createTooltip();
	const props = $state({ openDelay: 0, closeOnClick: true, disabled: false, ...initial });
	// The group of tooltips outside a Provider, which every trigger takes part in.
	const group = new TooltipDelayGroup(
		() => ({ delay: undefined, closeDelay: undefined, timeout: 0 }),
		{ scheduler, hasProvider: false },
	);
	const trigger = new TooltipTriggerStore(() => ({ tooltip, id: "t", ...props }), {
		scheduler,
		group,
	});
	root(() => trigger.connect());
	const element_ = element("t");
	tooltip.popup.registerTrigger("t", element_, TRIGGER_DATA);
	flushSync();
	return { tooltip, trigger, props, scheduler, element: element_ };
}

const hover = event("mousemove");
const nested = (trigger: Element) => ({ trigger, overNestedTrigger: true, insideTrigger: true });
const ownArea = (trigger: Element) => ({ trigger, overNestedTrigger: false, insideTrigger: true });

describe("TooltipTriggerStore", () => {
	it("is open while its tooltip is open from it", () => {
		const { tooltip, trigger, element: t } = setup();
		expect(trigger.state).toEqual({ open: false });
		tooltip.popup.setOpen(true, changeDetails(REASONS.triggerHover, "mouseenter", t));
		flushSync();
		expect(trigger.state).toEqual({ open: true });
	});

	describe("a nested trigger under the pointer", () => {
		it("closes a hover-opened tooltip and vetoes hover opening it", () => {
			const { tooltip, trigger, element: t } = setup();
			tooltip.popup.setOpen(true, changeDetails(REASONS.triggerHover, "mouseenter", t));
			flushSync();
			const opens = track(() => tooltip.popup.open);

			trigger.over(hover, nested(t));

			expect(tooltip.popup.open).toBe(false);
			// An effect saw the close with no flush of the test's own.
			expect(opens.runs).toEqual([true, false]);
			expect(trigger.mayOpenOnHover).toBe(false);
		});

		it("leaves a focus-opened tooltip open", () => {
			const { tooltip, trigger, element: t } = setup();
			tooltip.popup.setOpen(true, changeDetails(REASONS.triggerFocus, "focusin", t));
			flushSync();

			trigger.over(hover, nested(t));

			expect(tooltip.popup.open).toBe(true);
		});

		it("opens it again once a mouse comes back onto the trigger's own area", () => {
			const { tooltip, trigger, element: t } = setup();
			const opens = track(() => tooltip.popup.open);
			trigger.pointerEnter("mouse");
			trigger.over(hover, nested(t));
			trigger.over(hover, ownArea(t));
			expect(tooltip.popup.open).toBe(true);
			expect(trigger.mayOpenOnHover).toBe(true);
			// An effect saw the reopen with no flush of the test's own.
			expect(opens.runs).toEqual([false, true]);
		});

		it("opens it again after the open delay, unless the pointer left first", () => {
			const { tooltip, trigger, scheduler, element: t } = setup({ openDelay: 100 });
			trigger.pointerEnter("mouse");
			trigger.over(hover, nested(t));
			trigger.over(hover, ownArea(t));
			scheduler.advance(99);
			expect(tooltip.popup.open).toBe(false);
			scheduler.advance(1);
			expect(tooltip.popup.open).toBe(true);

			tooltip.popup.setOpen(false, changeDetails(REASONS.triggerHover, "mouseleave"));
			trigger.over(hover, nested(t));
			trigger.over(hover, ownArea(t));
			trigger.leave();
			scheduler.advance(100);
			expect(tooltip.popup.open).toBe(false);
		});

		it("doesn't reopen for a touch pointer or a disabled trigger", () => {
			const { tooltip, trigger, props, element: t } = setup();
			trigger.pointerEnter("touch");
			trigger.over(hover, nested(t));
			trigger.over(hover, ownArea(t));
			expect(tooltip.popup.open).toBe(false);

			trigger.pointerEnter("mouse");
			props.disabled = true;
			trigger.over(hover, nested(t));
			trigger.over(hover, ownArea(t));
			expect(tooltip.popup.open).toBe(false);
		});
	});

	describe("a press", () => {
		it("cancels a pending open and gives the tooltip its closeOnClick", () => {
			const { tooltip, trigger } = setup({ closeOnClick: false });
			const heard = vi.fn();
			tooltip.popup.events.on("openchange", heard);

			trigger.pointerDown(event("pointerdown"), "mouse");
			expect(heard).not.toHaveBeenCalled();

			const pressing = setup();
			pressing.tooltip.popup.events.on("openchange", heard);
			pressing.trigger.pointerDown(event("pointerdown"), "mouse");
			expect(heard).toHaveBeenCalledWith(
				expect.objectContaining({ open: false, reason: REASONS.triggerPress }),
			);
		});

		it("cancels nothing once the tooltip is open", () => {
			const { tooltip, trigger, element: t } = setup();
			tooltip.popup.setOpen(true, changeDetails(REASONS.triggerHover, "mouseenter", t));
			flushSync();
			const heard = vi.fn();
			tooltip.popup.events.on("openchange", heard);
			trigger.click(event("click"));
			expect(heard).not.toHaveBeenCalled();
		});
	});
});
