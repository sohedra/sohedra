// PopupStore through the Popover store and a kind without hover: onOpenChange unmounts, the open
// event, the press toggle, triggers and their data, the exit gate, part options, focus guards, the
// popup node, hover, the outside press of its behaviour row and its layer among open popups.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import {
	PATIENT_CLICK_THRESHOLD,
	type PopoverRootChangeEventReason,
	type PopoverStore,
} from "../../../src/components/popover/index.js";
import type { DismissBubbles } from "../../../src/foundation/dismiss/index.js";
import { HoverInteraction } from "../../../src/foundation/hover/index.js";
import { bound, createChangeEventDetails, REASONS } from "../../../src/foundation/kernel/index.js";
import { PopupTree } from "../../../src/foundation/popup-base/index.js";
import { type PopupBehavior, PopupStore } from "../../../src/foundation/popup/index.js";
import type { PopupAnswers } from "../../../src/foundation/popup/popup-behavior.js";
import { changeDetails as details } from "../../kit/kit-details.js";
import { root } from "../../kit/kit-effects.svelte.js";
import { createFakePlatform } from "../../kit/kit-fake-platform.js";
import { createPopover, type PopoverProps } from "../../kit/kit-popover.svelte.js";
import { element, event } from "../../kit/kit-stand-ins.js";

/** The Popover store, connected; time comes from `scheduler`, which tests step. */
function setup(initial: Partial<PopoverProps> = {}) {
	return createPopover(initial);
}

/** A plain kind's props as `$state`, with `open` for the binding. */
function createProps() {
	const props = $state<PopoverProps>({
		open: undefined,
		defaultOpen: undefined,
		triggerId: undefined,
		defaultTriggerId: undefined,
		onOpenChange: undefined,
		onOpenChangeComplete: undefined,
		modal: undefined,
	});
	return props;
}

describe("PopupStore", () => {
	it("unmounts once the close commits when unmount() is called inside onOpenChange", () => {
		const onOpenChangeComplete = vi.fn();
		const holder: { store?: PopoverStore } = {};
		const { store } = setup({
			defaultOpen: true,
			onOpenChangeComplete,
			onOpenChange: (open, eventDetails) => {
				if (!open) {
					eventDetails.preventUnmountOnClose();
					holder.store?.popup.unmount();
				}
			},
		});
		holder.store = store;
		store.popup.setOpen(false, details(REASONS.outsidePress));
		expect(store.popup.open).toBe(false);
		expect(store.popup.mounted).toBe(false);
		expect(onOpenChangeComplete).toHaveBeenCalledExactlyOnceWith(false);
	});

	it("drops an unmount() called inside a canceled close", () => {
		const holder: { store?: PopoverStore } = {};
		const { store } = setup({
			defaultOpen: true,
			onOpenChange: (open, eventDetails) => {
				if (!open) {
					holder.store?.popup.unmount();
					eventDetails.cancel();
				}
			},
		});
		holder.store = store;
		store.popup.setOpen(false, details(REASONS.outsidePress));
		expect(store.popup.open).toBe(true);
		expect(store.popup.mounted).toBe(true);
		// A later real close doesn't inherit the dropped call.
		store.popup.setOpen(false, details(REASONS.escapeKey, "keydown"));
		expect(store.popup.open).toBe(true);
	});

	it("keeps an unmount() requested in onOpenChange across a nested canceled change", () => {
		const onOpenChangeComplete = vi.fn();
		const holder: { store?: PopoverStore } = {};
		const { store } = setup({
			defaultOpen: true,
			onOpenChangeComplete,
			onOpenChange: (open, eventDetails) => {
				if (eventDetails.reason === REASONS.escapeKey) {
					eventDetails.cancel();
					return;
				}
				if (!open) {
					eventDetails.preventUnmountOnClose();
					holder.store?.popup.unmount();
					// A nested change the user declines doesn't drop the outer pending unmount.
					holder.store?.popup.setOpen(false, details(REASONS.escapeKey, "keydown"));
				}
			},
		});
		holder.store = store;
		store.popup.setOpen(false, details(REASONS.outsidePress));
		expect(store.popup.open).toBe(false);
		expect(store.popup.mounted).toBe(false);
		expect(onOpenChangeComplete).toHaveBeenCalledExactlyOnceWith(false);
	});

	it("records no open event type for a change without an event", () => {
		const { store } = setup();
		const withoutEvent = (reason: PopoverRootChangeEventReason) =>
			createChangeEventDetails(reason, undefined as unknown as MouseEvent);
		store.popup.setOpen(true, withoutEvent(REASONS.imperativeAction));
		expect(store.popup.open).toBe(true);
		expect(store.popup.openEvent).toBeUndefined();
		expect(store.popup.openEventType).toBeUndefined();
		store.popup.setOpen(false, details(REASONS.outsidePress));
		store.popup.setOpen(true, details(REASONS.triggerPress, "click"), { eventType: "click" });
		// Not click-like, so it doesn't replace the click open event.
		store.popup.setOpen(true, withoutEvent(REASONS.imperativeAction));
		expect(store.popup.openEventType).toBe("click");
	});

	it("keeps a click-like open event over a later hover open, and forgets it on close", () => {
		const { store } = setup();
		store.popup.setOpen(true, details(REASONS.triggerPress, "click"), { eventType: "click" });
		expect(store.popup.openEventType).toBe("click");
		store.popup.setOpen(true, details(REASONS.triggerHover, "mouseenter"), {
			eventType: "mouseenter",
		});
		expect(store.popup.openEventType).toBe("click");
		store.popup.setOpen(false, details(REASONS.outsidePress, "pointerdown"));
		expect(store.popup.openEventType).toBeUndefined();
		expect(store.popup.openEvent).toBeUndefined();
	});

	it("lets a click upgrade a hover open event", () => {
		const { store } = setup();
		store.popup.setOpen(true, details(REASONS.triggerHover, "mouseenter"), {
			eventType: "mouseenter",
		});
		expect(store.popup.openEventType).toBe("mouseenter");
		store.popup.setOpen(true, details(REASONS.triggerPress, "click"), { eventType: "click" });
		expect(store.popup.openEventType).toBe("click");
	});

	it("records the open event before the open-change listeners run", () => {
		const { store } = setup();
		const seen: (string | undefined)[] = [];
		store.popup.events.on("openchange", () => seen.push(store.popup.openEventType));
		store.popup.setOpen(true, details(REASONS.triggerPress, "click"), { eventType: "click" });
		expect(seen).toEqual(["click"]);
	});

	it("decides the trigger press toggle", () => {
		const { store, scheduler } = setup();
		expect(store.pressOpen(false)).toBe(true);
		store.popup.setOpen(true, details(REASONS.triggerHover, "mouseenter"), {
			eventType: "mouseenter",
		});
		// Another trigger takes over; the owning one sticks a fresh hover open (impatient click).
		expect(store.pressOpen(false)).toBe(true);
		expect(store.pressOpen(true)).toBe(true);
		scheduler.advance(PATIENT_CLICK_THRESHOLD);
		expect(store.pressOpen(true)).toBe(false);
		store.popup.setOpen(true, details(REASONS.triggerPress, "click"), { eventType: "click" });
		expect(store.pressOpen(true)).toBe(false);
	});

	it("registers triggers, claims an open popup without one, and keeps a replacement", () => {
		const { store } = setup({ defaultOpen: true });
		const first = element("first");
		const unregister = store.popup.registerTrigger("t", first, {
			payload: "a",
			disabled: false,
			openOnHover: true,
			closeDelay: 20,
		});
		expect(store.popup.activeTriggerId).toBe("t");
		expect(store.popup.activeTriggerElement).toBe(first);
		expect(store.popup.payload).toBe("a");
		expect(store.openOnHover).toBe(true);
		expect(store.popup.closeDelay).toBe(20);

		const second = element("second");
		store.popup.registerTrigger("t", second, {
			payload: "b",
			disabled: false,
			openOnHover: false,
			closeDelay: 0,
		});
		expect(store.popup.activeTriggerElement).toBe(second);
		expect(store.popup.payload).toBe("b");
		unregister();
		expect(store.popup.triggers.getById("t")).toBe(second);
	});

	it("forwards trigger data only from the trigger that owns the mounted popup", () => {
		const { store } = setup();
		const trigger = element("t");
		store.popup.registerTrigger("t", trigger, {
			payload: 1,
			disabled: false,
			openOnHover: false,
			closeDelay: 0,
		});
		const data = { payload: 2, disabled: true, openOnHover: true, closeDelay: 5 };
		store.popup.forwardTriggerData("t", trigger, data);
		expect(store.popup.payload).toBeUndefined();
		store.popup.setOpen(true, createChangeEventDetails(REASONS.triggerPress, event(), trigger), {
			eventType: "click",
		});
		flushSync();
		store.popup.forwardTriggerData("other", trigger, data);
		expect(store.popup.payload).toBeUndefined();
		store.popup.forwardTriggerData("t", trigger, data);
		expect(store.popup.payload).toBe(2);
		expect(store.disabled).toBe(true);
	});

	// Svelte re-runs a derived read in an effect teardown with the values from before the flush:
	// return focus reads the active trigger there, so state written while deriving would rewind and
	// the popup would neither unmount nor reopen.
	it("closes, unmounts and reopens when an effect teardown reads the active trigger", () => {
		const { store } = setup();
		const trigger = element("t");
		store.popup.registerTrigger("t", trigger, {
			payload: undefined,
			disabled: false,
			openOnHover: false,
			closeDelay: 0,
		});
		const open = () =>
			store.popup.setOpen(true, createChangeEventDetails(REASONS.triggerPress, event(), trigger), {
				eventType: "click",
			});
		open();
		flushSync();
		const seen: unknown[] = [];
		root(() => {
			$effect(() => {
				void store.popup.open;
				void store.popup.activeTriggerElement;
				return () => {
					seen.push(store.popup.activeTriggerElement);
				};
			});
		});
		flushSync();
		store.popup.setOpen(false, details(REASONS.triggerPress));
		flushSync();
		expect(seen).toContain(trigger);
		expect(store.popup.mounted).toBe(true);
		store.popup.unmount();
		flushSync();
		expect(store.popup.mounted).toBe(false);
		expect(store.popup.anchorElement).toBe(trigger);
		open();
		flushSync();
		expect(store.popup.mounted).toBe(true);
		expect(store.popup.activeTriggerElement).toBe(trigger);
	});

	it("waits for the exit animations only while closed, mounted and not kept", () => {
		const { store } = setup({
			defaultOpen: true,
			onOpenChange: (open, eventDetails) => {
				if (!open && eventDetails.reason === REASONS.escapeKey) {
					eventDetails.preventUnmountOnClose();
				}
			},
		});
		expect(store.popup.awaitingUnmount).toBe(false);
		store.popup.setOpen(false, details(REASONS.outsidePress));
		expect(store.popup.awaitingUnmount).toBe(true);
		store.popup.unmount();
		expect(store.popup.awaitingUnmount).toBe(false);
		store.popup.setOpen(true, details(REASONS.triggerPress), { eventType: "click" });
		flushSync();
		store.popup.setOpen(false, details(REASONS.escapeKey, "keydown"));
		expect(store.popup.awaitingUnmount).toBe(false);
	});

	it("derives the Popup and Positioner options", () => {
		const { store } = setup({ modal: true });
		store.popup.setPopupElement(element("popup"));
		expect(store.popup.focusManagerDisabled).toBe(true);
		expect(store.popup.defaultInitialFocus("touch")).toBe(store.popup.popupElement);
		expect(store.popup.defaultInitialFocus("mouse")).toBe(true);

		store.popup.setOpen(true, details(REASONS.triggerHover, "mouseenter"), {
			eventType: "mouseenter",
		});
		flushSync();
		expect(store.popup.focusManagerDisabled).toBe(true);
		expect(store.hasInternalBackdrop).toBe(false);

		store.popup.setOpen(true, details(REASONS.triggerPress), { eventType: "click" });
		expect(store.popup.focusManagerDisabled).toBe(false);
		expect(store.hasInternalBackdrop).toBe(true);

		store.popup.applyTriggerData({
			payload: undefined,
			disabled: false,
			openOnHover: true,
			closeDelay: 0,
		});
		expect(store.popup.hoverPopupEnabled).toBe(true);
		store.popup.applyTriggerData({
			payload: undefined,
			disabled: true,
			openOnHover: true,
			closeDelay: 0,
		});
		expect(store.popup.hoverPopupEnabled).toBe(false);

		expect(store.popup.triggerHoverEnabled(true, false)).toBe(true);
		expect(store.popup.triggerHoverEnabled(true, true)).toBe(false);
		store.popup.setOpenMethod("touch");
		expect(store.popup.triggerHoverEnabled(true, false)).toBe(false);
	});

	it("resolves the Popup's initial focus", () => {
		const { store } = setup();
		const target = element("target");
		expect(store.popup.resolveInitialFocus(undefined)).toBe(store.popup.defaultInitialFocus);
		expect(store.popup.resolveInitialFocus(false)).toBe(false);
		expect(store.popup.resolveInitialFocus(null)).toBe(null);
		expect(store.popup.resolveInitialFocus(target)).toBe(target);
	});

	it("derives the Positioner's backdrop, scroll lock and pointer rules", () => {
		const { store } = setup({ modal: true });
		expect(store.internalBackdropMounted).toBe(false);
		expect(store.popup.anchoredScrollLockEnabled).toBe(false);
		expect(store.popup.positionerIgnoresPointer).toBe(true);

		store.popup.setOpen(true, details(REASONS.triggerPress), { eventType: "click" });
		flushSync();
		expect(store.internalBackdropMounted).toBe(true);
		expect(store.popup.anchoredScrollLockEnabled).toBe(true);
		expect(store.popup.positionerIgnoresPointer).toBe(false);

		// Closing: still mounted until the exit animations finish.
		store.popup.setOpen(false, details(REASONS.outsidePress));
		flushSync();
		expect(store.internalBackdropMounted).toBe(true);
		expect(store.popup.anchoredScrollLockEnabled).toBe(false);
		expect(store.popup.positionerIgnoresPointer).toBe(true);

		store.popup.unmount();
		flushSync();
		expect(store.internalBackdropMounted).toBe(false);

		// A hover-opened modal popover has no internal backdrop and doesn't lock the scroll.
		store.popup.setOpen(true, details(REASONS.triggerHover, "mouseenter"), {
			eventType: "mouseenter",
		});
		flushSync();
		expect(store.internalBackdropMounted).toBe(false);
		expect(store.popup.anchoredScrollLockEnabled).toBe(false);
		expect(store.popup.positionerIgnoresPointer).toBe(false);
	});

	it("keeps the Positioner inert while closed, also while it animates out", () => {
		const { store } = setup();
		expect(store.popup.positionerInert).toBe(true);

		store.popup.setOpen(true, details(REASONS.triggerPress), { eventType: "click" });
		flushSync();
		expect(store.popup.positionerInert).toBe(false);

		store.popup.setOpen(false, details(REASONS.escapeKey));
		flushSync();
		expect(store.popup.mounted).toBe(true);
		expect(store.popup.positionerInert).toBe(true);
	});

	it("records the focus guard elements through its intents", () => {
		const { store } = setup();
		const before = element("before-trigger");
		const after = element("after-trigger");
		const content = element("before-content");
		store.popup.guards!.setGuardBeforeTrigger(before);
		store.popup.guards!.setGuardAfterTrigger(after);
		store.popup.guards!.setGuardBeforeContent(content);
		expect(store.popup.guards!.guardBeforeTrigger).toBe(before);
		expect(store.popup.guards!.guardAfterTrigger).toBe(after);
		expect(store.popup.guards!.guardBeforeContent).toBe(content);
		store.popup.guards!.setGuardBeforeTrigger(null);
		store.popup.guards!.setGuardAfterTrigger(null);
		store.popup.guards!.setGuardBeforeContent(null);
		expect(store.popup.guards!.guardBeforeTrigger).toBe(null);
		expect(store.popup.guards!.guardAfterTrigger).toBe(null);
		expect(store.popup.guards!.guardBeforeContent).toBe(null);
	});

	it("adds its popup node while connected", () => {
		const { store, tree } = setup();
		const cleanup = root(() => {
			$effect(() => store.popup.joinPopupTree("node", null));
		});
		flushSync();
		expect(tree.nodes.map((node) => node.id)).toEqual(["node"]);
		expect(store.popup.nodeId).toBe("node");
		cleanup();
		expect(tree.nodes).toEqual([]);
	});

	it("disposes hover timers when the Root's connect tears down", () => {
		const { store, disconnect, scheduler } = setup();
		const callback = vi.fn();
		store.popup.hover!.openChangeTimeout.start(100, callback);
		store.popup.hover!.restTimeout.start(100, callback);
		disconnect();
		scheduler.advance(200);
		expect(callback).not.toHaveBeenCalled();
	});

	const plain: PopupBehavior = { outsidePress: "sloppy", side: "bottom" };

	/** The popup of a kind whose behaviour row has no `hover`. */
	function createPlainPopup(props: PopoverProps, answers?: PopupAnswers) {
		return new PopupStore(() => props, {
			open: bound(
				() => props.open,
				(next) => (props.open = next),
			),
			defaultPopupId: "popup",
			tree: new PopupTree(),
			nested: false,
			platform: createFakePlatform(),
			kind: { name: "Plain", behavior: plain },
			answers,
		});
	}

	it("tells the tree whether its dismissals reach its ancestors", () => {
		expect(createPlainPopup(createProps()).dismissBubbles).toEqual({
			escapeKey: false,
			outsidePress: true,
		});
		const kind = $state<{ bubbles: DismissBubbles }>({ bubbles: { escapeKey: true } });
		const store = createPlainPopup(createProps(), { dismissBubbles: () => kind.bubbles });
		expect(store.dismissBubbles).toEqual({ escapeKey: true, outsidePress: true });
		kind.bubbles = false;
		expect(store.dismissBubbles).toEqual({ escapeKey: false, outsidePress: false });
	});

	it("builds hover state only for a kind whose behaviour row has hover", () => {
		const store = createPlainPopup(createProps());
		root(() => store.connect());
		flushSync();
		expect(store.hover).toBe(null);

		// Trigger data and a full open and close run without it.
		store.applyTriggerData({ payload: 1 });
		store.setOpen(true, details(REASONS.triggerPress));
		flushSync();
		store.setOpen(false, details(REASONS.outsidePress));
		flushSync();
		expect(store.payload).toBe(1);
		expect(store.open).toBe(false);

		expect(createPopover({}, { connect: false }).store.popup.hover).toBeInstanceOf(
			HoverInteraction,
		);
	});

	it("stacks each opening above the popups open now, an opening from outside too", () => {
		const first = createPopover();
		const second = createPopover();
		second.props.open = true;
		flushSync();
		first.store.popup.setOpen(true, details(REASONS.triggerPress));
		flushSync();

		const escape = event("keydown");
		first.store.popup.dismiss.claimEscape(escape);
		second.store.popup.dismiss.claimEscape(escape);
		expect(second.store.popup.dismiss.pageEscape(escape)).toBeNull();
		expect(first.store.popup.dismiss.pageEscape(escape)).not.toBeNull();
		expect(first.store.popup.open).toBe(false);
	});

	it("dismisses a focus-trapping popover on the press itself, for a mouse too", () => {
		const { props, store } = createPopover({}, { connect: false });
		expect(store.outsidePressEvent).toEqual({ mouse: "intentional", touch: "sloppy" });
		props.modal = true;
		expect(store.outsidePressEvent).toEqual({ mouse: "intentional", touch: "sloppy" });
		props.modal = "trap-focus";
		expect(store.outsidePressEvent).toEqual({ mouse: "sloppy", touch: "sloppy" });
	});
});
