// PopoverStore with several triggers: the payload a `defaultTriggerId` opens with, and the
// `trigger-change` instant a move between triggers stores, which no later close or reopening keeps.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import type { PopoverTriggerData } from "../../../src/components/popover/index.js";
import { REASONS } from "../../../src/foundation/kernel/index.js";
import type { PopupView } from "../../../src/foundation/popup/index.js";
import { useTriggerRegistration } from "../../../src/foundation/popup/popup-trigger-registration.svelte.js";
import { initialPosition, PositionerStore } from "../../../src/foundation/position/index.js";
import { changeDetails } from "../../kit/kit-details.js";
import { root } from "../../kit/kit-effects.svelte.js";
import {
	createPopover,
	type PopoverOptions,
	type PopoverProps,
} from "../../kit/kit-popover.svelte.js";
import { element } from "../../kit/kit-stand-ins.js";

const data = (payload: number): PopoverTriggerData<unknown> => ({
	payload,
	disabled: false,
	openOnHover: true,
	closeDelay: 0,
});

/**
 * Popover.Root with triggers `t1` and `t2` (payloads 1 and 2) registered as their parts register,
 * and a Positioner whose move to another trigger the platform waits for: `waits` holds one entry
 * per move, which the test finishes.
 */
function setup(initial: Partial<PopoverProps> = {}, options: PopoverOptions = {}) {
	const result = createPopover(initial, options);
	const popup = result.store.popup;
	const t1 = element("t1");
	const t2 = element("t2");
	const waits: { finish: () => void }[] = [];
	root(() => {
		useTriggerRegistration(() => ({ popup, id: "t1", element: t1, data: data(1) }));
		useTriggerRegistration(() => ({ popup, id: "t2", element: t2, data: data(2) }));
		new PositionerStore(() => ({ keepMounted: false }), {
			initial: initialPosition({ side: "bottom", align: "center", rtl: false }),
			popup: popup as unknown as PopupView,
		}).connect();
		// The platform's wait for a move's animations, canceled when the move is over.
		$effect(() => {
			void popup.anchorElement;
			if (!popup.activeTrigger.triggerChanging) {
				return;
			}
			let canceled = false;
			waits.push({
				finish: () => {
					if (!canceled) {
						popup.activeTrigger.finishTriggerChange();
					}
				},
			});
			return () => {
				canceled = true;
			};
		});
	});
	flushSync();
	/** A hover on `trigger` opens the popover from it, or moves it there. */
	const hover = (trigger: Element) => {
		popup.setOpen(true, changeDetails(REASONS.triggerHover, "mouseenter", trigger), {
			eventType: "mouseenter",
		});
		flushSync();
	};
	return { ...result, t1, t2, waits, hover };
}

describe("PopoverStore with detached triggers", () => {
	it("opens initially with the payload of a non-first `defaultTriggerId`", () => {
		const { store } = setup({ defaultOpen: true, defaultTriggerId: "t2" });
		expect(store.popup.open).toBe(true);
		expect(store.popup.activeTriggerId).toBe("t2");
		expect(store.popup.payload).toBe(2);
	});

	describe("the trigger-change instant", () => {
		it("does not restore the trigger-change instant after a reopen on the same trigger", () => {
			const { store, t1, t2, waits, hover } = setup();
			hover(t1);
			hover(t2);
			expect(waits).toHaveLength(1);

			store.popup.setOpen(false, changeDetails(REASONS.triggerHover, "mouseleave"));
			flushSync();
			hover(t2);
			waits[0]!.finish();

			expect(store.popup.instantType).toBeUndefined();
		});

		it("does not apply the trigger-change instant to a prop-driven close after a switch", () => {
			const { props, store, t1, waits } = setup({ open: false, triggerId: null });
			store.popup.setOpen(true, changeDetails(REASONS.triggerPress, "click", t1), {
				eventType: "click",
			});
			flushSync();
			props.triggerId = "t2";
			flushSync();
			waits[0]!.finish();
			expect(store.popup.instantType).toBe("trigger-change");

			props.open = false;
			flushSync();
			expect(store.popup.transitionStatus).toBe("ending");
			expect(store.popup.instantType).not.toBe("trigger-change");

			props.open = true;
			flushSync();
			expect(store.popup.instantType).toBeUndefined();
		});

		it("does not restore the trigger-change instant when a controlled close commits late", () => {
			let accepting = true;
			const onOpenChange = vi.fn();
			const { props, store, t1, t2, waits, hover } = setup(
				{ open: false, onOpenChange },
				{ accepts: () => accepting },
			);
			hover(t1);
			hover(t2);

			// The app accepts the close but commits `open={false}` later.
			accepting = false;
			store.popup.setOpen(false, changeDetails(REASONS.triggerHover, "mouseleave"));
			flushSync();
			expect(onOpenChange).toHaveBeenLastCalledWith(false, expect.anything());
			waits[0]!.finish();
			expect(store.popup.instantType).toBe("trigger-change");
			props.open = false;
			flushSync();

			expect(store.popup.transitionStatus).toBe("ending");
			expect(store.popup.instantType).not.toBe("trigger-change");
		});

		it("does not restore the trigger-change instant after a hover close has started", () => {
			const { store, t1, t2, waits, hover } = setup();
			hover(t1);
			hover(t2);

			store.popup.setOpen(false, changeDetails(REASONS.triggerHover, "mouseleave"));
			flushSync();
			waits[0]!.finish();

			expect(store.popup.transitionStatus).toBe("ending");
			expect(store.popup.instantType).toBeUndefined();
		});
	});
});
