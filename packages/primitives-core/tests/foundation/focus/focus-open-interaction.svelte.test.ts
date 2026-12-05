// FocusOpenInteraction on a tooltip: opening on visible focus after `delay`, a press or a hand-over
// blocking the next focus, the close after a blur, the window losing focus, and a stop.
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";

import { FocusOpenInteraction } from "../../../src/foundation/focus/index.js";
import { REASONS } from "../../../src/foundation/kernel/index.js";
import { changeDetails } from "../../kit/kit-details.js";
import { element, event } from "../../kit/kit-stand-ins.js";
import { createTooltip } from "../../kit/kit-tooltip.svelte.js";

/** A tooltip and its focus opening, as Tooltip.Trigger builds it, with `delay`. */
function setup(delay?: number) {
	const { store, scheduler } = createTooltip();
	const intent = new FocusOpenInteraction(() => ({ delay }), { popup: () => store.popup });
	return { store, scheduler, intent, trigger: element("t") };
}

const focusIn = event("focusin");
const visible = (trigger: Element, fromOtherTrigger = false) => ({
	trigger,
	visible: true,
	fromOtherTrigger,
});

describe("FocusOpenInteraction", () => {
	it("opens on visible focus, and a press blocks reopening that trigger until the pointer leaves", () => {
		const { store, intent, trigger } = setup();
		intent.focus(focusIn, { trigger, visible: false, fromOtherTrigger: false });
		expect(store.popup.open).toBe(false);
		intent.focus(focusIn, visible(trigger));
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
		intent.focus(focusIn, visible(trigger));
		expect(store.popup.open).toBe(false);
		intent.pointerLeft();
		intent.focus(focusIn, visible(trigger));
		expect(store.popup.open).toBe(true);
	});

	it.each([REASONS.listNavigation, REASONS.siblingOpen])(
		"doesn't reopen on the focus a %s close returns in the same task",
		(reason) => {
			const { store, scheduler, intent, trigger } = setup();
			intent.focus(focusIn, visible(trigger));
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
			intent.focus(focusIn, visible(trigger));
			expect(store.popup.open).toBe(false);
			// A later focus (arrowing back to the trigger) opens it again.
			scheduler.advance(0);
			intent.focus(focusIn, visible(trigger));
			expect(store.popup.open).toBe(true);
		},
	);

	it("lets another trigger open while one is blocked", () => {
		const { store, intent, trigger } = setup();
		intent.focus(focusIn, visible(trigger));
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
		intent.focus(focusIn, visible(element("other")));
		expect(store.popup.open).toBe(true);
	});

	it("closes after blur unless focus stayed inside or moved to another trigger", () => {
		const { store, scheduler, intent, trigger } = setup();
		intent.focus(focusIn, visible(trigger));
		intent.blur(event("focusout"), () => ({ leftPage: false, inside: true, intoTrigger: false }));
		scheduler.advance(0);
		expect(store.popup.open).toBe(true);
		intent.blur(event("focusout"), () => ({ leftPage: false, inside: false, intoTrigger: false }));
		scheduler.advance(0);
		expect(store.popup.open).toBe(false);
	});

	it("waits for `delay` before opening on focus", () => {
		const { store, scheduler, intent, trigger } = setup(300);
		intent.focus(focusIn, visible(trigger));
		scheduler.advance(299);
		expect(store.popup.open).toBe(false);
		scheduler.advance(1);
		expect(store.popup.open).toBe(true);
	});

	it("opens at once for focus from another trigger of the open popup, despite `delay`", () => {
		const { store, intent, trigger } = setup(300);
		store.popup.setOpen(true, changeDetails(REASONS.triggerHover, "mouseenter", trigger));
		flushSync();
		const other = element("other");
		intent.focus(focusIn, visible(other, true));
		expect(store.popup.activeTriggerElement).toBe(other);
		expect(store.popup.open).toBe(true);
	});

	it("drops a pending open once stopped", () => {
		const { store, scheduler, intent, trigger } = setup(300);
		intent.focus(focusIn, visible(trigger));
		intent.stop();
		scheduler.advance(300);
		expect(store.popup.open).toBe(false);
	});

	it("doesn't open on returning to the page when the window lost focus from the trigger", () => {
		const { store, intent, trigger } = setup();
		store.popup.setOpen(true, changeDetails(REASONS.triggerFocus, "focusin", trigger));
		flushSync();
		store.popup.setOpen(false, changeDetails(REASONS.outsidePress, "click"));
		flushSync();
		intent.windowBlurred(true);
		intent.focus(focusIn, visible(store.popup.anchorElement as Element));
		expect(store.popup.open).toBe(false);
	});
});
