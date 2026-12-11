// TriggerHover: a trigger's hover opening and closing a popup with its delays, rest and safe
// polygon.
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";

import { TriggerHover, SafePolygonSession } from "../../../src/foundation/hover/index.js";
import { REASONS } from "../../../src/foundation/kernel/index.js";
import { initialPosition, PositionerStore } from "../../../src/foundation/position/index.js";
import { changeDetails as details } from "../../kit/kit-details.js";
import { track } from "../../kit/kit-effects.svelte.js";
import { createHoverTrigger as setup, hoverTriggerProps as config } from "../../kit/kit-hover.js";
import { createMenu } from "../../kit/kit-menu.svelte.js";
import { element, event } from "../../kit/kit-stand-ins.js";

describe("TriggerHover", () => {
	it("opens after the open delay, and applies the commit at once", () => {
		const { store, triggerStore, target, scheduler } = setup({ delay: { open: 100 } });
		const opens = track(() => store.popup.open);
		triggerStore.enter(event("mouseenter"), target);
		expect(store.popup.open).toBe(false);
		scheduler.advance(100);
		expect(store.popup.open).toBe(true);
		expect(store.popup.openChangeReason).toBe(REASONS.triggerHover);
		// An effect saw the open state with no flush of the test's own.
		expect(opens.runs).toEqual([false, true]);
	});

	it("leaves a batched popup's hover commit to the platform's next update (a menu's)", () => {
		const { store, scheduler } = createMenu();
		const trigger = element("trigger");
		store.popup.registerTrigger("t", trigger, {
			payload: undefined,
			disabled: false,
			openOnHover: true,
			delay: 0,
			closeDelay: 0,
			treeLocation: { tree: null, parentNodeId: null },
		});
		const opens = track(() => store.popup.open);
		const triggerStore = new TriggerHover(() => config({ delay: { open: 0 } }), {
			popup: () => store.popup,
			scheduler,
		});
		triggerStore.enter(event("mouseenter"), {
			trigger,
			eventType: "mouseenter",
			overInactiveTrigger: false,
			withinAnchor: true,
		});
		expect(store.popup.open).toBe(true);
		expect(opens.runs).toEqual([false]);
	});

	it("opens only after the pointer rests with a rest-only delay", () => {
		const { store, triggerStore, target, scheduler } = setup({ restMs: 50 });
		triggerStore.enter(event("mouseenter"), target);
		scheduler.advance(100);
		expect(store.popup.open).toBe(false);
		triggerStore.move(event("mousemove"), target, 2, 0);
		scheduler.advance(49);
		expect(store.popup.open).toBe(false);
		// Small moves don't restart a pending rest.
		triggerStore.move(event("mousemove"), target, 1, 0);
		scheduler.advance(1);
		expect(store.popup.open).toBe(true);
	});

	it("doesn't let a pending rest open override a click open made meanwhile", () => {
		const { store, triggerStore, target, onOpenChange, scheduler } = setup({ restMs: 50 });
		triggerStore.enter(event("mouseenter"), target);
		triggerStore.move(event("mousemove"), target, 2, 0);
		store.popup.setOpen(true, details(REASONS.triggerPress, "click"), { eventType: "click" });
		scheduler.advance(50);
		expect(onOpenChange).toHaveBeenCalledTimes(1);
		expect(store.popup.openEventType).toBe("click");
	});

	it("drops a clicked trigger's pending rest open when another trigger takes over", () => {
		const { store, trigger, triggerStore, target, leave, onOpenChange, scheduler } = setup({
			restMs: 300,
		});
		const other = element("other");
		store.popup.registerTrigger("u", other, {
			payload: undefined,
			disabled: false,
			openOnHover: true,
			closeDelay: 0,
		});
		const otherStore = new TriggerHover(() => config({ restMs: 300 }), {
			popup: () => store.popup,
			scheduler,
		});
		triggerStore.enter(event("mouseenter"), target);
		triggerStore.move(event("mousemove"), { ...target, overInactiveTrigger: true }, 2, 0);
		scheduler.advance(100);
		store.popup.setOpen(true, details(REASONS.triggerPress, "click", trigger), {
			eventType: "click",
		});
		triggerStore.leave(event("mouseleave"), leave);
		otherStore.enter(event("mouseenter"), {
			trigger: other,
			eventType: "mouseenter",
			overInactiveTrigger: true,
			withinAnchor: false,
		});
		expect(store.popup.anchorElement).toBe(other);
		onOpenChange.mockClear();

		scheduler.advance(300);
		expect(onOpenChange).not.toHaveBeenCalled();
		expect(store.popup.anchorElement).toBe(other);
	});

	it("ignores non-mouse pointers when mouse-only", () => {
		const { store, triggerStore, target } = setup();
		triggerStore.pointerType("touch");
		triggerStore.enter(event("mouseenter"), target);
		expect(store.popup.open).toBe(false);
	});

	it("closes after the close delay when leaving, and the delay dies with the hover state", () => {
		const { store, triggerStore, target, leave, scheduler } = setup({ delay: { close: 100 } });
		triggerStore.enter(event("mouseenter"), target);
		expect(store.popup.open).toBe(true);
		triggerStore.leave(event("mouseleave"), leave);
		scheduler.advance(99);
		expect(store.popup.open).toBe(true);
		scheduler.advance(1);
		expect(store.popup.open).toBe(false);

		triggerStore.enter(event("mouseenter"), target);
		triggerStore.leave(event("mouseleave"), leave);
		store.popup.hover!.stop();
		scheduler.advance(200);
		expect(store.popup.open).toBe(true);
	});

	it("keeps a touch-hovered popup open when the pointer moves into it", () => {
		const { store, triggerStore, target, leave } = setup({ mouseOnly: false });
		triggerStore.pointerType("touch");
		triggerStore.enter(event("mouseenter"), target);
		expect(store.popup.open).toBe(true);
		triggerStore.leave(event("mouseleave"), { ...leave, intoPopup: true });
		expect(store.popup.open).toBe(true);
		triggerStore.leave(event("mouseleave"), leave);
		expect(store.popup.open).toBe(false);
	});

	it("doesn't close a click-opened popup on leave", () => {
		const { store, triggerStore, leave } = setup();
		store.popup.setOpen(true, details(REASONS.triggerPress, "click"), { eventType: "click" });
		triggerStore.leave(event("mouseleave"), leave);
		expect(store.popup.open).toBe(true);
	});

	it("reopens at once when re-entering during a hover close", () => {
		const { store, triggerStore, target, leave } = setup({ restMs: 50 });
		store.popup.setOpen(true, details(REASONS.triggerHover, "mouseenter"), {
			eventType: "mouseenter",
		});
		flushSync();
		store.popup.events.on("openchange", (d) => triggerStore.openChanged(d));
		triggerStore.leave(event("mouseleave"), leave);
		flushSync();
		expect(store.popup.open).toBe(false);
		expect(store.popup.transitionStatus).toBe("ending");
		triggerStore.enter(event("mouseenter"), target);
		expect(store.popup.open).toBe(true);
	});

	it("starts a safe polygon on leave once the Positioner reports a side", () => {
		const { store, target, leave, scheduler } = setup();
		const triggerStore = new TriggerHover(() => config({ safePolygon: true }), {
			popup: () => store.popup,
			scheduler,
		});
		triggerStore.enter(event("mouseenter"), target);
		expect(triggerStore.leave(event("mouseleave"), leave)).toBeUndefined();
		expect(store.popup.open).toBe(false);

		triggerStore.enter(event("mouseenter"), target);
		store.popup.positionerClaim.claim(
			{},
			new PositionerStore(() => ({ keepMounted: false }), {
				initial: initialPosition({ side: "bottom", align: "center", rtl: false }),
				popup: store.popup,
			}),
		);
		expect(triggerStore.leave(event("mouseleave"), leave)).toBeInstanceOf(SafePolygonSession);
		expect(store.popup.open).toBe(true);
	});
});
