import { createChangeEventDetails, REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { type LynxElement, type LynxMouseEvent, page } from "@sohedra/svelte-lynx";
import { on } from "svelte/events";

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
/** That press while the button is down, and whether it opened the popup, which hasn't closed since. */
interface HeldPress {
	readonly view: ListTriggerPressView;
	isOpening: boolean;
}
let held: HeldPress | null = null;
/** How many triggers are on the page. */
let triggers = 0;
let stopListening: (() => void) | null = null;

/** Whether the mouse press on its way began on the trigger of `popup`, up to its tap: the press was its answer. */
export const isTriggerPress = (popup: ListTriggerPressView["popup"]): boolean =>
	pressedPopup === popup;

/**
 * For the popup's element: the tap of such a press lands on what the popup put under the mouse, and neither
 * an item nor a control in one is to hear it.
 */
export const catchTriggerTap = (popup: ListTriggerPressView["popup"]): Props =>
	isTriggerPress(popup) ? { oncatchtapcapture: () => {} } : {};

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

function endPress(): void {
	cancelEnd?.();
	held = null;
	pressedPopup = null;
}

function onrelease(event: LynxMouseEvent): void {
	if (!held) return;
	const press = held;
	held = null;
	const { scheduler, tree } = lynxPlatform;
	cancelEnd = scheduler.timeout(() => (pressedPopup = null), TAP_WITHIN);
	const { popup, triggerElement } = press.view;
	const nested = popup.tree?.children(popup.nodeId) ?? [];
	const inside = [triggerElement, popup.positionerElement].concat(
		nested.map((node) => node.context?.popupElement ?? null),
	);
	if (!triggerElement || inside.some((element) => tree.contains(element, event.target))) return;
	void isNear(triggerElement, event).then((near) => {
		if (!near && press.isOpening) {
			press.view.releasePress(event);
		}
	});
}

/** The page hears each press begin and end, wherever the mouse is by then, once for all triggers. */
function listen(): () => void {
	triggers += 1;
	if (triggers === 1) {
		const offPress = on(page, "mousedown", endPress, { capture: true });
		const offRelease = on(page, "mouseup", onrelease, { capture: true });
		stopListening = () => {
			offPress();
			offRelease();
			endPress();
		};
	}
	return () => {
		triggers -= 1;
		if (triggers === 0) {
			stopListening?.();
		}
	};
}

/**
 * A list popup's trigger under a mouse: a press opens the list as the button goes down, so that one press
 * goes on to an item, and its release outside the trigger and the popup closes it again. Returns the
 * trigger's props. Call it while the part starts.
 */
export function useListTriggerPress(view: ListTriggerPressView): Props {
	if (isPhone()) return {};
	let press: HeldPress | null = null;

	// While the trigger is there, the page listens for it.
	$effect(listen);
	// A popup that closes no longer waits for the release of the press that opened it.
	$effect(() => {
		if (!view.popup.open && press) {
			press.isOpening = false;
		}
	});

	return {
		// Before the app's own `onmousedown`, which may keep the press, and with it its tap, from opening.
		onmousedowncapture(event: LynxMouseEvent) {
			if ((event.buttons & MAIN_BUTTON) === 0) return;
			press = { view, isOpening: false };
			held = press;
			pressedPopup = view.popup;
		},
		onmousedown(event: LynxMouseEvent) {
			const { popup, triggerElement } = view;
			if (!press || press !== held || !triggerElement) return;
			const isAnchor = popup.anchorElement === triggerElement;
			const next = view.pressOpen({ press: "mousedown", isAnchor });
			if (next === null) return;
			press.isOpening = next && !popup.open;
			if (!popup.open) popup.setOpenMethod("mouse");
			popup.setOpen(next, createChangeEventDetails(REASONS.triggerPress, event, triggerElement), {
				eventType: "mousedown",
				keyboardClick: false,
			});
		},
	};
}
