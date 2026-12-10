// TooltipStore: the instant types its changes imply, a disabled Root closing or hiding, the active
// trigger unmounting, a pending open cancelled, the parts' state and the handle's inert store.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { createTooltipHandle, type TooltipStore } from "../../../src/components/tooltip/index.js";
import { REASONS } from "../../../src/foundation/kernel/index.js";
import { HANDLE_STORE } from "../../../src/foundation/popup/index.js";
import { initialPosition, PositionerStore } from "../../../src/foundation/position/index.js";
import { changeDetails } from "../../kit/kit-details.js";
import { element, event } from "../../kit/kit-stand-ins.js";
import { createTooltip, TRIGGER_DATA, type TooltipProps } from "../../kit/kit-tooltip.svelte.js";

/** The store as Tooltip.Root builds it, connected; time comes from `scheduler`, which tests step. */
function setup(initial: Partial<TooltipProps> = {}) {
	return createTooltip(initial);
}

const details = (reason: string, trigger?: object) =>
	changeDetails(reason as typeof REASONS.triggerHover, "mouseenter", trigger);

/** The Positioner's store of `store`'s popup, as its part builds it, before it is measured. */
function positioner(store: TooltipStore) {
	return new PositionerStore(() => ({ keepMounted: false }), {
		initial: initialPosition({ side: "top", align: "center", rtl: false }),
		popup: store.popup,
	});
}

describe("TooltipStore", () => {
	describe("instant", () => {
		it("skips transitions for a focus open and a dismiss close, not for hover", () => {
			const { store } = setup();
			store.popup.setOpen(true, details(REASONS.triggerFocus));
			expect(store.instant).toBe("focus");
			store.popup.setOpen(false, details(REASONS.escapeKey));
			expect(store.instant).toBe("dismiss");
			store.popup.setOpen(true, details(REASONS.triggerHover));
			expect(store.instant).toBe(undefined);
			store.popup.setOpen(false, details(REASONS.triggerPress));
			expect(store.instant).toBe("dismiss");
		});

		it("shows `dismiss` while closing by Escape, and not in the next opening from outside", () => {
			const { props, store } = setup();
			store.popup.setOpen(true, details(REASONS.triggerFocus));
			flushSync();
			store.popup.setOpen(false, details(REASONS.escapeKey));
			flushSync();
			expect(store.popup.transitionStatus).toBe("ending");
			expect(store.instant).toBe("dismiss");

			props.open = true;
			expect(store.instant).toBe(undefined);
			flushSync();
			expect(store.instant).toBe(undefined);
		});

		it("inherits neither `dismiss` nor `focus` in an opening for a reason with no type", () => {
			const { store } = setup();
			store.popup.setOpen(true, details(REASONS.triggerFocus));
			store.popup.setOpen(false, details(REASONS.escapeKey));
			store.popup.setOpen(true, details(REASONS.imperativeAction));
			expect(store.instant).toBe(undefined);

			store.popup.setOpen(false, details(REASONS.triggerHover));
			store.popup.setOpen(true, details(REASONS.triggerFocus));
			store.popup.setOpen(false, details(REASONS.outsidePress));
			expect(store.instant).toBe("focus");
			store.popup.setOpen(true, details(REASONS.imperativeAction));
			expect(store.instant).toBe(undefined);
		});

		it("reports `delay` during the instant phase and while closing for a sibling", () => {
			const { store } = setup();
			store.popup.setOpen(true, details(REASONS.triggerFocus));
			// The open renders before the sibling closes it (an open and a close in one update never mount).
			flushSync();
			store.setInstantPhase(true);
			expect(store.instant).toBe("delay");
			store.setInstantPhase(false);
			expect(store.instant).toBe("focus");
			store.closeForSibling();
			flushSync();
			expect(store.popup.transitionStatus).toBe("ending");
			expect(store.instant).toBe("delay");
		});

		it("reports `delay` once a sibling opens while it is already closing, reporting no close", () => {
			const onOpenChange = vi.fn();
			const { store } = setup({ onOpenChange });
			store.popup.setOpen(true, details(REASONS.triggerFocus));
			flushSync();
			store.popup.setOpen(false, details(REASONS.escapeKey));
			flushSync();
			expect(store.instant).toBe("dismiss");
			onOpenChange.mockClear();

			store.closeForSibling();

			expect(store.instant).toBe("delay");
			expect(onOpenChange).not.toHaveBeenCalled();
		});

		it("gives the Positioner `tracking-cursor` while it follows the cursor", () => {
			const { props, store } = setup();
			store.popup.setOpen(true, details(REASONS.triggerFocus));
			expect(store.positionerInstant).toBe("focus");
			props.trackCursorAxis = "x";
			expect(store.positionerInstant).toBe("tracking-cursor");
		});
	});

	describe("when the Root becomes disabled", () => {
		it("closes with reason `disabled` when the Root becomes disabled while open", () => {
			const onOpenChange = vi.fn();
			const { props, store } = setup({ onOpenChange });
			store.popup.setOpen(true, details(REASONS.triggerHover));
			props.disabled = true;
			flushSync();
			expect(store.popup.open).toBe(false);
			expect(onOpenChange).toHaveBeenLastCalledWith(
				false,
				expect.objectContaining({ reason: REASONS.disabled }),
			);
		});

		it("hides while disabled when the app cancels the close, and shows again once enabled", () => {
			const { props, store } = setup({
				onOpenChange: (_open, eventDetails) => {
					if (eventDetails.reason === REASONS.disabled) {
						eventDetails.cancel();
					}
				},
			});
			store.popup.setOpen(true, details(REASONS.triggerHover));
			flushSync();

			props.disabled = true;
			flushSync();
			expect(store.popup.open).toBe(true);
			expect(store.popup.awaitingUnmount).toBe(true);
			store.popup.unmount();
			flushSync();
			expect(store.popup.mounted).toBe(false);

			props.disabled = false;
			flushSync();
			expect(store.popup.mounted).toBe(true);
		});

		it("stops its hover and its triggers' Root props, unless it follows the cursor", () => {
			const { props, store } = setup();
			expect(store.popup.hoverPopupEnabled).toBe(true);
			expect(store.interactionPropsActive).toBe(false);
			props.trackCursorAxis = "both";
			expect(store.interactionPropsActive).toBe(true);
			expect(store.appliesRootTriggerProps("t")).toBe(true);
			props.disabled = true;
			expect(store.popup.hoverPopupEnabled).toBe(false);
			expect(store.interactionPropsActive).toBe(false);
			expect(store.popup.triggerHoverEnabled(true, true)).toBe(false);
			expect(store.popup.triggerHoverEnabled(false, false)).toBe(true);
		});
	});

	describe("when the active trigger unmounts", () => {
		it("closes once the active trigger unmounts, after the current work", () => {
			const onOpenChange = vi.fn();
			const { store, scheduler } = setup({ onOpenChange });
			const trigger = element("a");
			const unregister = store.popup.registerTrigger("a", trigger, TRIGGER_DATA);
			store.popup.setOpen(true, details(REASONS.triggerHover, trigger));
			flushSync();
			unregister();
			flushSync();
			expect(store.popup.open).toBe(true);
			scheduler.runMicrotasks();
			expect(store.popup.open).toBe(false);
			expect(onOpenChange).toHaveBeenLastCalledWith(
				false,
				expect.objectContaining({ reason: REASONS.none }),
			);
		});

		it("stays open when a replacement trigger registers under the same id first", () => {
			const { store, scheduler } = setup();
			const trigger = element("a");
			const unregister = store.popup.registerTrigger("a", trigger, TRIGGER_DATA);
			store.popup.setOpen(true, details(REASONS.triggerHover, trigger));
			flushSync();
			unregister();
			store.popup.registerTrigger("a", element("a2"), TRIGGER_DATA);
			flushSync();
			scheduler.runMicrotasks();
			expect(store.popup.open).toBe(true);
		});

		it("keeps the trigger when the close on unmount is canceled", () => {
			const { store, scheduler } = setup({
				onOpenChange: (_open, eventDetails) => {
					if (eventDetails.reason === REASONS.none) {
						eventDetails.cancel();
					}
				},
			});
			const trigger = element("a");
			const unregister = store.popup.registerTrigger("a", trigger, TRIGGER_DATA);
			store.popup.setOpen(true, details(REASONS.triggerHover, trigger));
			flushSync();
			unregister();
			flushSync();
			scheduler.runMicrotasks();
			expect(store.popup.open).toBe(true);
			expect(store.popup.activeTriggerId).toBe("a");
		});
	});

	describe("a press on a trigger", () => {
		it("cancels a pending open without reporting a change", () => {
			const onOpenChange = vi.fn();
			const { store } = setup({ onOpenChange });
			const listener = vi.fn();
			store.popup.events.on("openchange", listener);
			store.cancelPendingOpen(event("pointerdown"));
			expect(onOpenChange).not.toHaveBeenCalled();
			expect(listener).toHaveBeenCalledWith(
				expect.objectContaining({ open: false, reason: REASONS.triggerPress }),
			);
		});

		it("takes the owning trigger's closeOnClick and close delay", () => {
			const { store } = setup();
			const trigger = element("a");
			store.popup.registerTrigger("a", trigger, {
				...TRIGGER_DATA,
				closeOnClick: false,
				closeDelay: 80,
			});
			store.popup.setOpen(true, details(REASONS.triggerHover, trigger));
			flushSync();
			store.popup.forwardTriggerData("a", trigger, {
				...TRIGGER_DATA,
				closeOnClick: false,
				closeDelay: 80,
			});
			expect(store.popup.closeDelay).toBe(80);
			store.setCloseOnClick(true);
			store.popup.applyTriggerData({ ...TRIGGER_DATA, closeDelay: 20 });
			expect(store.popup.closeDelay).toBe(20);
		});
	});

	describe("its hover", () => {
		it("is hover-open only for an opening by hover", () => {
			const { store } = setup();
			store.popup.setOpen(true, details(REASONS.triggerFocus));
			expect(store.isHoverOpen).toBe(false);
			store.popup.setOpen(false, details(REASONS.escapeKey));
			store.popup.setOpen(true, details(REASONS.triggerHover));
			expect(store.isHoverOpen).toBe(true);
		});

		it("is hoverable unless disableHoverablePopup is set or it follows the cursor on both axes", () => {
			const { props, store } = setup();
			expect(store.hoverablePopup).toBe(true);
			props.trackCursorAxis = "both";
			expect(store.hoverablePopup).toBe(false);
			props.trackCursorAxis = "x";
			props.disableHoverablePopup = true;
			expect(store.hoverablePopup).toBe(false);
		});
	});

	describe("the parts' state", () => {
		it("gives the Positioner, Popup, Arrow and Viewport the open state, side and instant type", () => {
			const { store } = setup();
			store.popup.setOpen(true, details(REASONS.triggerFocus));
			flushSync();
			const measured = positioner(store);
			expect(store.positionerState(measured)).toEqual({
				open: true,
				side: "top",
				align: "center",
				anchorHidden: false,
				instant: "focus",
			});
			expect(store.popupState(measured)).toEqual({
				open: true,
				side: "top",
				align: "center",
				instant: "focus",
				transitionStatus: store.popup.transitionStatus,
			});
			expect(store.arrowState(measured)).toEqual({
				open: true,
				side: "top",
				align: "center",
				// Unmeasured: the arrow can't point at the anchor yet.
				uncentered: true,
				instant: "focus",
			});
			expect(
				store.viewportState({
					activationDirection: undefined,
					transitioning: false,
					instant: undefined,
				}),
			).toEqual({ activationDirection: undefined, transitioning: false, instant: "focus" });
		});

		it("lets pointer input through the Positioner while closed or not hoverable", () => {
			const { props, store } = setup();
			expect(store.popup.positionerIgnoresPointer).toBe(true);
			store.popup.setOpen(true, details(REASONS.triggerHover));
			expect(store.popup.positionerIgnoresPointer).toBe(false);
			props.disableHoverablePopup = true;
			expect(store.popup.positionerIgnoresPointer).toBe(true);
		});

		it("takes no focus and renders no focus guards", () => {
			const { store } = setup();
			expect(store.popup.focusManagerDisabled).toBe(true);
			expect(store.popup.hasTriggerFocusGuards(undefined)).toBe(false);
			expect(store.popup.resolveInitialFocus(undefined)).toBe(true);
			const target = element("target");
			expect(store.popup.resolveInitialFocus(target)).toBe(target);
		});

		it("keeps the virtual element it follows the cursor with", () => {
			const { store } = setup();
			const reference = { name: "cursor" };
			store.setPositionReference(reference);
			expect(store.positionReference).toBe(reference);
			store.setPositionReference(null);
			expect(store.positionReference).toBe(null);
		});
	});

	describe("its handle", () => {
		it("exposes an inert store that never opens while no Root is attached", () => {
			const handle = createTooltipHandle();
			const detached = handle[HANDLE_STORE];
			expect(detached.popup.setOpen(true, details(REASONS.triggerHover))).toBe(false);
			expect(detached.popup.open).toBe(false);
			expect(handle.isOpen).toBe(false);
		});

		it("holds the store while its Root is connected", () => {
			const handle = createTooltipHandle();
			const { store } = setup({ handle });
			expect(handle[HANDLE_STORE]).toBe(store);
		});
	});
});
