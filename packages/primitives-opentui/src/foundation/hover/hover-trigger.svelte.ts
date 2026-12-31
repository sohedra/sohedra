import type { MouseEvent } from "@opentui/core";
import {
	type HoverPopupView,
	type SafePolygonSession,
	TriggerHover,
} from "@sohedra/primitives-core/foundation/hover";
import { elementOf, useRenderer } from "@sohedra/svelte-opentui";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";
import { on } from "svelte/events";

import { isMouseOver, isWithin, type OpenTUITypes, usePlatform } from "../kernel/index.js";
import { isEnabledTrigger } from "../popup-base/index.js";
import { boxOf, pointOf, rectOf } from "./hover-cells.js";
import { blockMouse, mouseMoved, onMouseArrival } from "./hover-pointer-block.js";
import type { HoverTrigger, HoverTriggerOptions } from "./hover-types.js";

/** Whether the mouse is on `element`. */
function isOn(element: OpenTUIElement | null, event: MouseEvent): boolean {
	const box = boxOf(element);
	return box !== null && !box.isDestroyed && isMouseOver(event, box);
}

/** Whether the mouse is on one of the popup's triggers that is on. */
export function isInsideEnabledTrigger(
	event: MouseEvent,
	triggers: HoverPopupView<OpenTUITypes>["triggers"],
): boolean {
	return [...triggers.elements()].some(
		(trigger) => isEnabledTrigger(trigger) && isOn(trigger, event),
	);
}

/**
 * Feeds the app's mouse moves, and the one that left the trigger, to a safe-polygon session. OpenTUI
 * reports none over a cell that no box covers: the session closes the popup then, as for a mouse that
 * rests on the way.
 */
function trackSafePolygon(
	popup: HoverPopupView<OpenTUITypes>,
	session: SafePolygonSession<OpenTUITypes>,
	leave: MouseEvent,
	follow: (handler: ((event: MouseEvent) => void) | null) => void,
) {
	if (popup.hover?.blockPointerEvents) {
		popup.hover.setPointerBlock(blockMouse(() => [popup.anchorElement, popup.positionerElement]));
	}
	const handler = (event: MouseEvent) => {
		const anchor = boxOf(popup.anchorElement);
		const floating = boxOf(popup.positionerElement);
		if (!anchor || !floating) {
			session.move(null);
			return;
		}
		const isLeave = event === leave;
		const isOverPopup = isMouseOver(event, floating);
		session.move({
			...pointOf(event),
			isLeave,
			isOverPopup,
			isOverAnchor: isMouseOver(event, anchor),
			leavingIntoPopup: isLeave && isOverPopup,
			measure: () => ({ anchor: rectOf(anchor), popup: rectOf(floating) }),
		});
	};
	popup.hover?.setCloseTracker({
		// Boundary: the event of a hover change here is always the mouse's.
		handler: (event) => handler(event as MouseEvent),
		stop() {
			follow(null);
			session.stop();
		},
	});
	follow(handler);
	handler(leave);
}

/**
 * The trigger side of a popup's hover: hands the mouse on the trigger to the popup's hover store, which
 * decides. `options` is read whenever needed; its `popup` is the one the trigger reads now. `props` go
 * on the trigger's element. Call it while the trigger starts.
 */
export function useHoverTrigger(options: () => HoverTriggerOptions): HoverTrigger {
	const popup = $derived(options().popup);
	const enabled = $derived(options().enabled);
	const { scheduler } = usePlatform();
	// Boundary: an app that `render` started has its root element.
	const root = elementOf(useRenderer().root)!;
	const hover = new TriggerHover<OpenTUITypes>(options, { popup: () => popup, scheduler });

	/** Whether the mouse is on the trigger: OpenTUI also tells of moves between what is in it. */
	let isInside = false;
	let last = { x: 0, y: 0 };
	/** What hears the mouse anywhere in the app, while it is on its way to the popup. */
	let followed: ((event: MouseEvent) => void) | null = null;

	/** What core asks of the trigger the mouse is on. */
	function targetOf(eventType: "mouseenter" | "mousemove") {
		const trigger = options().triggerElement!;
		const isAnchor = popup.anchorElement === trigger;
		return {
			trigger,
			eventType,
			overInactiveTrigger: popup.triggers.hasElement(trigger) && !isAnchor,
			withinAnchor: isAnchor,
		};
	}

	function enter(event: MouseEvent) {
		if (isInside || !options().triggerElement) return;
		isInside = true;
		last = { x: event.x, y: event.y };
		hover.pointerType("mouse");
		if (enabled) {
			hover.enter(event, targetOf("mouseenter"));
		}
	}
	function move(event: MouseEvent) {
		// The mouse may have come while it was on its way to another popup.
		enter(event);
		if (!isInside) return;
		const from = pointOf(last);
		const to = pointOf(event);
		last = { x: event.x, y: event.y };
		const target = targetOf("mousemove");
		hover.move(event, target, to.clientX - from.clientX, to.clientY - from.clientY);
	}
	const onMouseOver = (event: MouseEvent) =>
		onMouseArrival(options().triggerElement, event, () => enter(event));
	const onMouseMove = (event: MouseEvent) =>
		onMouseArrival(options().triggerElement, event, () => move(event));
	function onMouseOut(event: MouseEvent) {
		if (isInside && !isOn(options().triggerElement, event)) {
			leave(event);
		}
	}
	/** The mouse is elsewhere in the app: also on what lies over the trigger, which OpenTUI names alone. */
	function onMouseElsewhere(event: MouseEvent) {
		mouseMoved(event);
		const { triggerElement, popupIgnoresMouse } = options();
		const box = boxOf(triggerElement);
		const floating = boxOf(popup.positionerElement);
		if (!isInside || !box || isWithin(event.target, box)) return;
		const isThroughPopup =
			popupIgnoresMouse && floating !== null && isWithin(event.target, floating);
		if (!isThroughPopup || !isOn(triggerElement, event)) {
			leave(event);
		}
	}
	function leave(event: MouseEvent) {
		const trigger = options().triggerElement;
		isInside = false;
		options().left?.();
		if (!enabled) return;
		const session = hover.leave(event, {
			trigger,
			intoEnabledTrigger: isInsideEnabledTrigger(event, popup.triggers),
			intoPopup: isOn(popup.positionerElement, event),
			...pointOf(event),
		});
		if (session) {
			trackSafePolygon(popup, session, event, (handler) => (followed = handler));
		}
	}

	// The mouse in the app, while the trigger is on. Added here, as only an effect can add a listener.
	$effect(() => {
		if (!enabled) return;
		const onMove = (event: MouseEvent) => {
			onMouseElsewhere(event);
			followed?.(event);
		};
		// Boundary: Svelte's `on` names the DOM's types; the binding's elements take OpenTUI's events.
		const offs = [
			on(root as never, "MouseMove", onMove as never),
			on(root as never, "MouseOver", onMouseElsewhere as never),
		];
		return () => {
			for (const off of offs) {
				off();
			}
		};
	});
	// While on, a close cancels this trigger's pending delays and the safe polygon.
	$effect(() => {
		if (!enabled) return;
		return popup.events.on("openchange", hover.openChanged);
	});

	return { props: { onMouseOver, onMouseMove, onMouseOut } };
}
