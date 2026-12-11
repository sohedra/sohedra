// FocusOpening on a tooltip: opening on visible focus after `delay`, a press or a hand-over
// blocking the next focus, the close after a blur, the window losing focus, and a stop.
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";

import { createTooltipHandle } from "../../../src/components/tooltip/index.js";
import { FocusOpening } from "../../../src/foundation/focus/index.js";
import { REASONS } from "../../../src/foundation/kernel/index.js";
import { HANDLE_ATTACH, HANDLE_STORE } from "../../../src/foundation/popup/index.js";
import { changeDetails } from "../../kit/kit-details.js";
import { root } from "../../kit/kit-effects.svelte.js";
import {
	createFakePlatform,
	fakeElement,
	focusApp,
	leaveFocus,
	moveFocus,
} from "../../kit/kit-fake-platform.js";
import { event } from "../../kit/kit-stand-ins.js";
import { createTooltip } from "../../kit/kit-tooltip.svelte.js";

const focusIn = event("focusin");
const focusOut = event("focusout");

/** A tooltip and its focus opening, as Tooltip.Trigger builds it, with `delay`. */
function setup(delay?: number, platform = createFakePlatform()) {
	const { store, scheduler } = createTooltip({}, platform);
	const intent = new FocusOpening(() => ({ delay }), {
		popup: () => store.popup,
		platform,
	});
	/**
	 * Focus arrives on `trigger` (`visible`: as keyboard focus) and the platform has reported it;
	 * `fromOtherTrigger`: it came from another trigger of the popup.
	 */
	const focusOn = (trigger: object, visible = true, fromOtherTrigger = false) => {
		moveFocus(platform, trigger, { visible });
		intent.focus(focusIn, { trigger, fromOtherTrigger });
		scheduler.runMicrotasks();
	};
	/** Focus leaves the trigger for `next`, and the platform has reported it. */
	const blurTo = (next: object, isEnabledTrigger = false) => {
		moveFocus(platform, next);
		intent.blur(focusOut, () => isEnabledTrigger);
		scheduler.runMicrotasks();
	};
	return { store, platform, scheduler, intent, trigger: fakeElement("t"), focusOn, blurTo };
}

describe("FocusOpening", () => {
	it("opens on visible focus, and a press blocks reopening that trigger until the pointer leaves", () => {
		const { store, intent, trigger, focusOn } = setup();
		focusOn(trigger, false);
		expect(store.popup.open).toBe(false);
		focusOn(trigger);
		expect(store.popup.open).toBe(true);
		flushSync();
		store.popup.setOpen(false, changeDetails(REASONS.triggerPress, "click", trigger));
		flushSync();
		intent.openChanged({
			open: false,
			reason: REASONS.triggerPress,
			event: event(),
			nested: false,
			trigger: undefined,
		});
		focusOn(trigger);
		expect(store.popup.open).toBe(false);
		intent.pointerLeft();
		focusOn(trigger);
		expect(store.popup.open).toBe(true);
	});

	it.each([REASONS.listNavigation, REASONS.siblingOpen])(
		"doesn't reopen on the focus a %s close returns in the same task",
		(reason) => {
			const { store, scheduler, intent, trigger, focusOn } = setup();
			focusOn(trigger);
			expect(store.popup.open).toBe(true);
			flushSync();
			store.popup.setOpen(false, changeDetails(reason, "click", trigger));
			flushSync();
			intent.openChanged({
				open: false,
				reason,
				event: event(),
				nested: true,
				trigger: undefined,
			});
			focusOn(trigger);
			expect(store.popup.open).toBe(false);
			// A later focus (arrowing back to the trigger) opens it again.
			scheduler.advance(0);
			focusOn(trigger);
			expect(store.popup.open).toBe(true);
		},
	);

	it("lets another trigger open while one is blocked", () => {
		const { store, intent, trigger, focusOn } = setup();
		focusOn(trigger);
		flushSync();
		store.popup.setOpen(false, changeDetails(REASONS.escapeKey, "keydown", trigger));
		flushSync();
		intent.openChanged({
			open: false,
			reason: REASONS.escapeKey,
			event: event(),
			nested: false,
			trigger: undefined,
		});
		focusOn(fakeElement("other"));
		expect(store.popup.open).toBe(true);
	});

	it("closes after blur unless focus stayed inside or moved to another trigger", () => {
		const { store, scheduler, trigger, blurTo } = setup();
		store.popup.setOpen(true, changeDetails(REASONS.triggerFocus, "focusin", trigger));
		flushSync();
		blurTo(fakeElement("another trigger"), true);
		scheduler.advance(0);
		expect(store.popup.open).toBe(true);
		blurTo(trigger);
		scheduler.advance(0);
		expect(store.popup.open).toBe(true);
		blurTo(fakeElement("outside"));
		scheduler.advance(0);
		expect(store.popup.open).toBe(false);
	});

	it("waits for a host that can't say where focus went, closing only once nothing took it", () => {
		const platform = createFakePlatform({ settleWait: 50 });
		const { store, scheduler, intent, trigger } = setup(undefined, platform);
		const destroy = root(() => intent.connect());
		store.popup.setOpen(true, changeDetails(REASONS.triggerFocus, "focusin", trigger));
		flushSync();
		const otherTrigger = fakeElement("another trigger");
		leaveFocus(platform);
		intent.blur(focusOut, (element) => element === otherTrigger);
		scheduler.runMicrotasks();
		flushSync();
		scheduler.advance(20);
		moveFocus(platform, otherTrigger);
		scheduler.runMicrotasks();
		flushSync();
		scheduler.advance(100);
		expect(store.popup.open).toBe(true);

		leaveFocus(platform);
		intent.blur(focusOut, () => false);
		scheduler.runMicrotasks();
		flushSync();
		scheduler.advance(20);
		expect(store.popup.open).toBe(true);
		scheduler.advance(30);
		flushSync();
		expect(store.popup.open).toBe(false);
		destroy();
	});

	it("waits for `delay` before opening on focus", () => {
		const { store, scheduler, trigger, focusOn } = setup(300);
		focusOn(trigger);
		scheduler.advance(299);
		expect(store.popup.open).toBe(false);
		scheduler.advance(1);
		expect(store.popup.open).toBe(true);
	});

	it("opens at once for focus from another trigger of the open popup, despite `delay`", () => {
		const { store, trigger, focusOn } = setup(300);
		store.popup.setOpen(true, changeDetails(REASONS.triggerHover, "mouseenter", trigger));
		flushSync();
		const other = fakeElement("other");
		focusOn(other, true, true);
		expect(store.popup.activeTriggerElement).toBe(other);
		expect(store.popup.open).toBe(true);
	});

	it("times a detached trigger on the page's platform: a Root attached during `delay` opens", () => {
		const platform = createFakePlatform();
		const { store, scheduler } = createTooltip({}, platform);
		const handle = createTooltipHandle();
		const intent = new FocusOpening(() => ({ delay: 300 }), {
			popup: () => handle[HANDLE_STORE].popup,
			platform,
		});
		const trigger = fakeElement("t");
		store.popup.triggers.add("t", trigger);
		moveFocus(platform, trigger, { visible: true });
		intent.focus(focusIn, { trigger, fromOtherTrigger: false });
		scheduler.runMicrotasks();
		handle[HANDLE_ATTACH](store, scheduler);
		scheduler.advance(300);
		expect(store.popup.open).toBe(true);
	});

	it("drops a pending open once stopped", () => {
		const { store, scheduler, intent, trigger, focusOn } = setup(300);
		focusOn(trigger);
		intent.stop();
		scheduler.advance(300);
		expect(store.popup.open).toBe(false);
	});

	it("doesn't open on returning to the page when the window lost focus from the trigger", () => {
		const { store, platform, scheduler, intent, trigger, focusOn } = setup();
		store.popup.setOpen(true, changeDetails(REASONS.triggerFocus, "focusin", trigger));
		flushSync();
		store.popup.setOpen(false, changeDetails(REASONS.outsidePress, "click"));
		flushSync();
		const anchor = store.popup.anchorElement as object;
		moveFocus(platform, anchor);
		focusApp(platform, false);
		scheduler.runMicrotasks();
		intent.windowBlurred();
		focusOn(anchor);
		expect(store.popup.open).toBe(false);
	});
});
