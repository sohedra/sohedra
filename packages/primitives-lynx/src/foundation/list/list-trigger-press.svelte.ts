import { createChangeEventDetails, REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { type LynxElement, type LynxMouseEvent, page } from "@sohedra/svelte-lynx";
import { on } from "svelte/events";

import type { PressEvent } from "../button/index.js";
import { isPhone, lynxPlatform, type Props } from "../kernel/index.js";
import type { ListTriggerPressView } from "./list-types.js";

/** The main button in a mouse event's `buttons`: its number in `button` differs from app to app. */
const MAIN_BUTTON = 1;

/** How long after a release Lynx may still tell of the press as a tap, in ms. */
const TAP_WITHIN = 100;

/** How far off the trigger a release still counts as on it, in px. */
const SLIPS_BY = 5;

/** The popup whose trigger the mouse is pressed on, up to the press's tap. There is one mouse. */
let pressedPopup: ListTriggerPressView["popup"] | null = $state.raw(null);
/** Drops the end of a press that waits for its tap. */
let cancelEnd: (() => void) | null = null;

/** Whether the mouse press on its way began on the trigger of `popup`, which has answered it, up to its tap. */
export const isTriggerPress = (popup: ListTriggerPressView["popup"]): boolean =>
	pressedPopup === popup;

/** For an item's `after`, before its button's: the tap of such a press isn't one on the item it put under the mouse. */
export function dropTriggerTap(merged: Props): Props {
	// Boundary: the merged props are the item's, with its press.
	const { ontap } = merged as { readonly ontap?: (event: PressEvent) => unknown };
	return {
		...merged,
		ontap(event: PressEvent) {
			if (event.type === "keydown" || !pressedPopup) {
				ontap?.(event);
			}
		},
	};
}

/** Whether the mouse is on `element`, or just off it. */
async function isNear(element: LynxElement, { pageX, pageY }: LynxMouseEvent): Promise<boolean> {
	// One that has left the page is nowhere.
	const box = await element.invoke("boundingClientRect").catch(() => null);
	return (
		box !== null &&
		pageX >= box.left - SLIPS_BY &&
		pageX <= box.right + SLIPS_BY &&
		pageY >= box.top - SLIPS_BY &&
		pageY <= box.bottom + SLIPS_BY
	);
}

/**
 * A list popup's trigger under a mouse: a press opens the list as the button goes down, so that one press
 * goes on to an item, and its release outside the trigger and the popup closes it again. Returns the
 * trigger's props. Call it while the part starts.
 */
export function useListTriggerPress(view: ListTriggerPressView): Props {
	if (isPhone()) return {};
	const { scheduler, tree } = lynxPlatform;
	/** Whether the button is down on this trigger. */
	let isDown = false;
	/** Whether that press opened the popup, which hasn't closed since. */
	let isOpening = false;

	function onpress() {
		cancelEnd?.();
		isDown = false;
		pressedPopup = null;
	}
	function onrelease(event: LynxMouseEvent) {
		if (!isDown) return;
		isDown = false;
		cancelEnd = scheduler.timeout(() => (pressedPopup = null), TAP_WITHIN);
		const { popup, triggerElement } = view;
		const isInside =
			tree.contains(triggerElement, event.target) ||
			tree.contains(popup.positionerElement, event.target);
		if (isInside || !triggerElement) return;
		void isNear(triggerElement, event).then((near) => {
			if (!near && isOpening) {
				view.releasePress(event, { outside: true });
			}
		});
	}
	// While the trigger is there, the page hears each press begin and end, wherever the mouse is by then.
	$effect(() => {
		const offPress = on(page, "mousedown", onpress, { capture: true });
		const offRelease = on(page, "mouseup", onrelease, { capture: true });
		return () => {
			offPress();
			offRelease();
			if (isDown) {
				pressedPopup = null;
			}
		};
	});
	// A popup that closes no longer waits for the release of the press that opened it.
	$effect(() => {
		if (!view.popup.open) {
			isOpening = false;
		}
	});

	return {
		onmousedown(event: LynxMouseEvent) {
			const { popup, triggerElement } = view;
			if ((event.buttons & MAIN_BUTTON) === 0 || !triggerElement) return;
			const isAnchor = popup.anchorElement === triggerElement;
			const next = view.pressOpen({ press: "mousedown", isAnchor });
			if (next === null) return;
			isDown = true;
			pressedPopup = popup;
			isOpening = next && !popup.open;
			if (!popup.open) popup.setOpenMethod("mouse");
			popup.setOpen(next, createChangeEventDetails(REASONS.triggerPress, event, triggerElement), {
				eventType: "mousedown",
				keyboardClick: false,
			});
		},
	};
}
