// PopoverStore with hover triggers, wired as Popover.Trigger wires them: two triggers a press and a
// hover share, a click inside the patient-click window, and a pending hover open whose trigger or
// Root goes away.
import { flushSync } from "svelte";
import { describe, expect, it, onTestFinished, vi } from "vitest";

import {
	createPopoverHandle,
	PATIENT_CLICK_THRESHOLD,
	type PopoverStore,
} from "../../../src/components/popover/index.js";
import { TriggerHover } from "../../../src/foundation/hover/index.js";
import {
	createChangeEventDetails,
	REASONS,
	type Scheduler,
} from "../../../src/foundation/kernel/index.js";
import { HANDLE_STORE } from "../../../src/foundation/popup/index.js";
import { useTriggerRegistration } from "../../../src/foundation/popup/popup-trigger-registration.svelte.js";
import { root } from "../../kit/kit-effects.svelte.js";
import { hoverTriggerProps } from "../../kit/kit-hover.js";
import { createPopover } from "../../kit/kit-popover.svelte.js";
import { element, event } from "../../kit/kit-stand-ins.js";

/**
 * A hover trigger of the popover `popup()` returns, with Popover.Trigger's timing: `delay` is the
 * rest before opening, `closeDelay` the wait after leaving. It follows the popup's open changes.
 */
function hoverTrigger(
	popup: () => PopoverStore["popup"],
	scheduler: Scheduler,
	name: string,
	{ delay = 0, closeDelay = 0 }: { delay?: number; closeDelay?: number } = {},
) {
	const trigger = element(name);
	const hover = new TriggerHover(
		() =>
			hoverTriggerProps({
				enabled: popup().triggerHoverEnabled(true, false),
				restMs: delay,
				delay: { close: closeDelay },
				safePolygon: true,
			}),
		{ popup, scheduler },
	);
	onTestFinished(popup().events.on("openchange", (change) => hover.openChanged(change)));
	const target = () => ({
		trigger,
		eventType: "mouseenter" as const,
		overInactiveTrigger: popup().anchorElement !== null && popup().anchorElement !== trigger,
		withinAnchor: popup().anchorElement === trigger,
	});
	return {
		element: trigger,
		/** The pointer comes onto the trigger and rests there. */
		hover() {
			hover.enter(event("mouseenter"), target());
			hover.move(event("mousemove"), target(), 2, 0);
			flushSync();
		},
		/** The pointer leaves the trigger, for another trigger (`intoTrigger`) or for the page. */
		leave({ intoTrigger = false }: { intoTrigger?: boolean } = {}) {
			hover.leave(event("mouseleave"), {
				trigger,
				intoEnabledTrigger: intoTrigger,
				intoPopup: false,
				clientX: 0,
				clientY: 0,
			});
			flushSync();
		},
	};
}

/** Popover.Root with `onOpenChange`, and two hover triggers, `a` and `b`, registered with it. */
function setup(timing: { delay?: number; closeDelay?: number } = {}) {
	const onOpenChange = vi.fn();
	const { store, scheduler } = createPopover({ onOpenChange });
	const registered = (name: string) => {
		const trigger = hoverTrigger(() => store.popup, scheduler, name, timing);
		onTestFinished(
			store.popup.registerTrigger(name, trigger.element, {
				payload: undefined,
				disabled: false,
				openOnHover: true,
				closeDelay: timing.closeDelay ?? 0,
			}),
		);
		return {
			...trigger,
			press() {
				store.pressTrigger(
					{ element: trigger.element, disabled: false },
					createChangeEventDetails(
						REASONS.triggerPress,
						event("click", { detail: 1 }) as MouseEvent,
						trigger.element,
					),
					{ keyboardClick: false, eventType: "click" },
				);
				flushSync();
			},
		};
	};
	const a = registered("a");
	const b = registered("b");
	flushSync();
	return { store, scheduler, onOpenChange, a, b };
}

describe("PopoverStore with hover triggers", () => {
	it("keeps the popover open when re-hovered and clicked within the patient threshold", () => {
		const { store, scheduler, a } = setup({ delay: 100 });
		a.hover();
		scheduler.advance(100);
		expect(store.popup.open).toBe(true);
		scheduler.advance(PATIENT_CLICK_THRESHOLD);

		a.leave();
		a.hover();
		a.press();

		expect(store.popup.open).toBe(true);
	});

	describe("on two triggers, clicked on one and hovered on the other", () => {
		const CLOSE_DELAY = 100;

		/** Clicks `a` open and takes the pointer away; the click holds the popover open. */
		function clickOpenAndLeave() {
			const result = setup({ closeDelay: CLOSE_DELAY });
			result.a.hover();
			result.a.press();
			result.a.leave();
			result.scheduler.advance(CLOSE_DELAY);
			expect(result.store.popup.anchorElement).toBe(result.a.element);
			return result;
		}

		it("closes when the pointer leaves the trigger a hover moved the popover to", () => {
			const { store, scheduler, onOpenChange, b } = clickOpenAndLeave();
			b.hover();
			expect(store.popup.anchorElement).toBe(b.element);

			onOpenChange.mockClear();
			b.leave();
			scheduler.advance(CLOSE_DELAY);

			expect(store.popup.open).toBe(false);
			expect(onOpenChange).toHaveBeenCalledTimes(1);
			expect(onOpenChange).toHaveBeenLastCalledWith(
				false,
				expect.objectContaining({ reason: REASONS.triggerHover }),
			);
		});

		it("closes on leave after the hover brought the popover back to the clicked trigger", () => {
			const { store, scheduler, a, b } = clickOpenAndLeave();
			b.hover();
			b.leave({ intoTrigger: true });
			a.hover();
			expect(store.popup.anchorElement).toBe(a.element);

			a.leave();
			scheduler.advance(CLOSE_DELAY);
			expect(store.popup.open).toBe(false);
		});

		it("holds the popover open again after a click on the trigger the hover moved it to", () => {
			const { store, scheduler, b } = clickOpenAndLeave();
			b.hover();
			b.press();
			expect(store.popup.anchorElement).toBe(b.element);

			b.leave();
			scheduler.advance(CLOSE_DELAY);
			expect(store.popup.open).toBe(true);
			expect(store.popup.anchorElement).toBe(b.element);
		});

		it("closes on leave when a hover on one trigger was moved to the other by hover", () => {
			const { store, scheduler, a, b } = setup({ closeDelay: CLOSE_DELAY });
			a.hover();
			expect(store.popup.anchorElement).toBe(a.element);
			a.leave({ intoTrigger: true });
			b.hover();
			expect(store.popup.anchorElement).toBe(b.element);

			b.leave();
			scheduler.advance(CLOSE_DELAY);
			expect(store.popup.open).toBe(false);
		});
	});

	it("doesn't open a removed Root from a detached trigger's pending hover", () => {
		const handle = createPopoverHandle();
		const onOpenChange = vi.fn();
		const { scheduler, disconnect } = createPopover({ handle, onOpenChange });
		const trigger = hoverTrigger(() => handle[HANDLE_STORE].popup, scheduler, "trigger", {
			delay: 100,
		});

		trigger.hover();
		scheduler.advance(50);
		disconnect();
		scheduler.advance(200);

		expect(onOpenChange).not.toHaveBeenCalled();
	});

	it("doesn't open a popover from a trigger's pending hover once its handle moved on and it unmounted", () => {
		const first = createPopoverHandle();
		const second = createPopoverHandle();
		const onOpenChange = vi.fn();
		const onOpenChange2 = vi.fn();
		const { scheduler } = createPopover({ handle: first, onOpenChange });
		const { scheduler: scheduler2 } = createPopover({
			handle: second,
			onOpenChange: onOpenChange2,
		});

		let handle = $state.raw(first);
		const popup = () => handle[HANDLE_STORE].popup;
		const trigger = hoverTrigger(popup, scheduler, "trigger", { delay: 100 });
		const data = { payload: undefined, disabled: false, openOnHover: true, closeDelay: 0 };
		const unmount = root(() =>
			useTriggerRegistration(() => ({
				popup: popup(),
				id: "trigger",
				element: trigger.element,
				data,
			})),
		);
		flushSync();

		trigger.hover();
		scheduler.advance(50);
		handle = second;
		flushSync();
		unmount();
		scheduler.advance(200);
		scheduler2.advance(200);

		expect(onOpenChange).not.toHaveBeenCalled();
		expect(onOpenChange2).not.toHaveBeenCalled();
	});
});
