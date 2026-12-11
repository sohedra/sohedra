// PreviewCardStore: the hovered point a hover opening anchors to, the payload of an opening without
// a trigger, its instant types, when the Root's interaction props reach the triggers, the active
// trigger unmounting, the parts' state and the handle's inert store.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import {
	createPreviewCardHandle,
	PREVIEW_CARD_CLOSE_DELAY,
	PreviewCardStore,
	type PreviewCardStoreProps,
} from "../../../src/components/preview-card/index.js";
import { bound, type PlatformTypes, REASONS } from "../../../src/foundation/kernel/index.js";
import { HANDLE_STORE } from "../../../src/foundation/popup/index.js";
import { initialPosition, PositionerStore } from "../../../src/foundation/position/index.js";
import { changeDetails } from "../../kit/kit-details.js";
import { root } from "../../kit/kit-effects.svelte.js";
import { createFakePlatform } from "../../kit/kit-fake-platform.js";
import { element, event } from "../../kit/kit-stand-ins.js";

/** PreviewCard.Root's props as `$state`, the way the component exposes them, with the binding. */
type Props = PreviewCardStoreProps<unknown, PlatformTypes> & { open: boolean | undefined };
type MutableProps = { -readonly [K in keyof Props]: Props[K] };

/** The store as PreviewCard.Root builds it, connected; time comes from `scheduler`. */
function setup(initial: Partial<MutableProps> = {}) {
	const props = $state<MutableProps>({
		open: undefined,
		defaultOpen: undefined,
		triggerId: undefined,
		defaultTriggerId: undefined,
		onOpenChange: undefined,
		onOpenChangeComplete: undefined,
		...initial,
	});
	const platform = createFakePlatform({ events: { none: () => event("sohedra") } });
	const store = new PreviewCardStore(() => props, {
		open: bound(
			() => props.open,
			(next) => (props.open = next),
		),
		defaultPopupId: "card",
		tree: null,
		nested: false,
		platform,
	});
	root(() => store.connect());
	flushSync();
	return { props, store, scheduler: platform.scheduler };
}

const hover = (trigger?: object) => changeDetails(REASONS.triggerHover, "mouseenter", trigger);
const data = (payload?: unknown) => ({ payload, closeDelay: 300 });

describe("PreviewCardStore", () => {
	describe("the point it anchors to", () => {
		it("anchors a hover opening to the point measured for its trigger", () => {
			const { store } = setup();
			const trigger = element("a");
			store.popup.registerTrigger("a", trigger, data());
			const point = { x: 5, y: 25, lineIndex: 1, element: trigger };
			store.popup.setOpen(true, hover(trigger), { eventType: "mouseenter", inlinePoint: point });
			expect(store.inlinePoint).toBe(point);
		});

		it("keeps a point the trigger already recorded, and ignores moves over the opening trigger", () => {
			const { store } = setup();
			const trigger = element("a");
			store.popup.registerTrigger("a", trigger, data());
			const tracked = { x: 1, y: 1, lineIndex: 0, element: trigger };
			store.trackInlinePoint("a", tracked);
			store.popup.setOpen(true, hover(trigger), {
				inlinePoint: { x: 9, y: 9, lineIndex: 1, element: trigger },
			});
			flushSync();
			expect(store.inlinePoint).toBe(tracked);
			store.trackInlinePoint("a", { x: 2, y: 2, element: trigger });
			expect(store.inlinePoint).toBe(tracked);
			store.clearInlinePoint();
			expect(store.inlinePoint).toBe(undefined);
		});

		it("forgets the point once the card unmounts", () => {
			const { store } = setup();
			const trigger = element("a");
			store.popup.registerTrigger("a", trigger, data());
			const point = { x: 5, y: 25, lineIndex: 1, element: trigger };
			store.popup.setOpen(true, hover(trigger), { inlinePoint: point });
			flushSync();
			store.popup.setOpen(false, hover());
			flushSync();
			expect(store.inlinePoint).toBe(point);
			// The platform reports the end of the exit.
			store.popup.unmount();
			flushSync();
			expect(store.inlinePoint).toBe(undefined);
		});
	});

	describe("its payload and instant type", () => {
		it("drops the payload of an opening without a trigger", () => {
			const { store } = setup();
			const trigger = element("a");
			store.popup.registerTrigger("a", trigger, data("A"));
			store.popup.registerTrigger("b", element("b"), data("B"));
			store.popup.setOpen(true, hover(trigger));
			flushSync();
			// The owning trigger forwards its data while it owns the mounted card.
			store.popup.forwardTriggerData("a", trigger, data("A"));
			expect(store.popup.payload).toBe("A");
			store.popup.setOpen(false, hover());
			store.popup.setOpen(true, hover());
			expect(store.popup.payload).toBe(undefined);
		});

		it("skips transitions for a focus open and a dismiss close, and takes the trigger's close delay", () => {
			const { store } = setup();
			expect(store.popup.closeDelay).toBe(PREVIEW_CARD_CLOSE_DELAY);
			const trigger = element("a");
			store.popup.registerTrigger("a", trigger, data());
			store.popup.setOpen(true, changeDetails(REASONS.triggerFocus, "focusin", trigger));
			flushSync();
			expect(store.instant).toBe("focus");
			store.popup.forwardTriggerData("a", trigger, { payload: undefined, closeDelay: 40 });
			expect(store.popup.closeDelay).toBe(40);
			store.popup.setOpen(false, changeDetails(REASONS.escapeKey, "keydown"));
			expect(store.instant).toBe("dismiss");
		});
	});

	describe("the Root's interaction props", () => {
		it("lets the Root's interaction props through only while open or mounted", () => {
			const { store } = setup();
			expect(store.interactionPropsActive).toBe(false);
			store.popup.setOpen(true, hover());
			expect(store.interactionPropsActive).toBe(true);
		});

		it("lets them through at all times with a handle", () => {
			const { store } = setup({ handle: createPreviewCardHandle() });
			expect(store.interactionPropsActive).toBe(true);
		});
	});

	describe("when the active trigger unmounts", () => {
		it("closes after the current work, with no reason", () => {
			const onOpenChange = vi.fn();
			const { store, scheduler } = setup({ onOpenChange });
			const trigger = element("a");
			const unregister = store.popup.registerTrigger("a", trigger, data());
			store.popup.setOpen(true, hover(trigger));
			flushSync();
			unregister();
			flushSync();
			scheduler.runMicrotasks();
			expect(store.popup.open).toBe(false);
			expect(onOpenChange).toHaveBeenLastCalledWith(
				false,
				expect.objectContaining({ reason: REASONS.none }),
			);
		});
	});

	describe("the parts' state", () => {
		it("gives the Trigger, Positioner, Popup, Backdrop and Viewport the open state", () => {
			const { store } = setup();
			const trigger = element("a");
			store.popup.registerTrigger("a", trigger, data());
			expect(store.popup.positionerInert).toBe(true);
			expect(store.popup.positionerIgnoresPointer).toBe(true);
			store.popup.setOpen(true, hover(trigger));
			flushSync();
			const measured = new PositionerStore(() => ({ keepMounted: false }), {
				initial: initialPosition({ side: "bottom", align: "center", rtl: false }),
				popup: store.popup,
			});
			expect(store.triggerState("a")).toEqual({ open: true });
			expect(store.triggerState("b")).toEqual({ open: false });
			expect(store.positionerState(measured)).toEqual({
				open: true,
				side: "bottom",
				align: "center",
				anchorHidden: false,
				instant: undefined,
			});
			expect(store.popupState(measured)).toEqual({
				open: true,
				side: "bottom",
				align: "center",
				instant: undefined,
				transitionStatus: store.popup.transitionStatus,
			});
			expect(store.backdropState).toEqual({
				open: true,
				transitionStatus: store.popup.transitionStatus,
			});
			expect(
				store.viewportState({
					activationDirection: "right",
					transitioning: true,
					instant: undefined,
				}),
			).toEqual({
				activationDirection: "right",
				transitioning: true,
				instant: undefined,
			});
			expect(store.popup.positionerInert).toBe(false);
			expect(store.popup.positionerIgnoresPointer).toBe(false);
		});

		it("opens on hover from any trigger, takes no focus and renders no focus guards", () => {
			const { store } = setup();
			expect(store.popup.triggerHoverEnabled(false, false)).toBe(true);
			expect(store.popup.hasTriggerFocusGuards(undefined)).toBe(false);
			expect(store.popup.resolveInitialFocus(undefined)).toBe(true);
			expect(store.enclosingTree).toBe(null);
		});
	});

	describe("its handle", () => {
		it("exposes an inert store that never opens while no Root is attached", () => {
			const handle = createPreviewCardHandle();
			const detached = handle[HANDLE_STORE];
			expect(detached.popup.setOpen(true, hover())).toBe(false);
			expect(handle.isOpen).toBe(false);
		});

		it("holds the store while its Root is connected", () => {
			const handle = createPreviewCardHandle();
			const { store } = setup({ handle });
			expect(handle[HANDLE_STORE]).toBe(store);
			store.popup.setOpen(true, hover());
			flushSync();
			expect(handle.isOpen).toBe(true);
		});
	});
});
