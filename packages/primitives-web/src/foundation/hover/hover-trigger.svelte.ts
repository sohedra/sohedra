import {
	type HoverTriggerTarget,
	HoverTriggerInteraction,
	type SafePolygonSession,
	type HoverPopupView,
} from "@sohedra/primitives-core/foundation/hover";
import type { OpenChangeDetails } from "@sohedra/primitives-core/foundation/kernel";
import { flushSync } from "svelte";
import { on } from "svelte/events";

import {
	contains,
	getInteractionEventType,
	getPointerType,
	elementOf,
	getTarget,
	getTargetElement,
	isElement,
	ownerDocument,
	type WebTypes,
} from "../kernel/index.js";
import { HoverTriggerDataAttributes } from "./hover-attributes.js";
import { blockPointerEventsOverTrigger } from "./hover-pointer-block.svelte.js";
import type { HoverTrigger, HoverTriggerOptions } from "./hover-types.js";

/** Whether `target` is in a registered trigger that isn't disabled. */
export function isInsideEnabledTrigger(
	target: EventTarget | null,
	triggers: HoverPopupView<WebTypes>["triggers"],
): boolean {
	if (!isElement(target)) {
		return false;
	}
	if (triggers.hasElement(target)) {
		return !target.hasAttribute(HoverTriggerDataAttributes.triggerDisabled);
	}
	for (const [, trigger] of triggers.entries()) {
		if (contains(trigger, target)) {
			return !trigger.hasAttribute(HoverTriggerDataAttributes.triggerDisabled);
		}
	}
	return false;
}

/** Whether `currentTarget` (or `target` in it) is a registered trigger other than the anchor. */
function isOverInactiveTrigger(
	popup: HoverPopupView<WebTypes>,
	anchorElement: Element | null,
	currentTarget: Element,
	target: EventTarget | null,
) {
	if (popup.triggers.hasElement(currentTarget)) {
		return !anchorElement || !contains(anchorElement, currentTarget);
	}
	if (!isElement(target)) {
		return false;
	}
	return (
		popup.triggers.hasMatchingElement((trigger) => contains(trigger, target)) &&
		(!anchorElement || !contains(anchorElement, target))
	);
}

/** The trigger the pointer is over: the registered one containing the target, or the anchor. */
function resolveTarget(
	popup: HoverPopupView<WebTypes>,
	event: MouseEvent,
): HoverTriggerTarget<WebTypes> {
	const eventTarget = getTarget(event);
	const currentTarget = event.currentTarget as Element;
	const anchorElement = popup.anchorElement;
	let trigger: Element = currentTarget;
	// Wrapper or delegated listeners: resolve the trigger from the target.
	if (isElement(eventTarget) && !popup.triggers.hasElement(eventTarget)) {
		for (const element of popup.triggers.elements()) {
			if (contains(element, eventTarget)) {
				trigger = element;
				break;
			}
		}
	}
	if (
		isElement(currentTarget) &&
		isElement(anchorElement) &&
		!popup.triggers.hasElement(currentTarget) &&
		contains(currentTarget, anchorElement)
	) {
		trigger = anchorElement;
	}
	return {
		trigger,
		eventType: getInteractionEventType(event),
		overInactiveTrigger: isOverInactiveTrigger(popup, anchorElement, trigger, eventTarget),
		withinAnchor: isElement(anchorElement) && contains(anchorElement, trigger),
	};
}

/**
 * Feeds document `mousemove`s (and the `mouseleave` that started it) to a safe-polygon session,
 * measuring the trigger and the element the pointer travels to (`floating`) on demand.
 */
function trackSafePolygon(
	popup: HoverPopupView<WebTypes>,
	session: SafePolygonSession<WebTypes>,
	leave: MouseEvent,
	floating: () => Element | null,
) {
	const doc = ownerDocument(popup.anchorElement);
	const handler = (event: MouseEvent) => {
		const anchor = popup.anchorElement;
		const positioner = floating() as HTMLElement | null;
		if (!anchor || !positioner) {
			session.move(null);
			return;
		}
		const target = getTargetElement(event);
		const isLeave = event.type === "mouseleave";
		session.move({
			clientX: event.clientX,
			clientY: event.clientY,
			isLeave,
			isOverPopup: contains(positioner, target),
			isOverAnchor: contains(anchor, target),
			leavingIntoPopup:
				isLeave && isElement(event.relatedTarget) && contains(positioner, event.relatedTarget),
			measure: () => ({
				anchor: anchor.getBoundingClientRect(),
				popup: positioner.getBoundingClientRect(),
			}),
		});
	};
	const shared = popup.hover;
	// A popup hover never opens tracks no pointer.
	if (shared === null) {
		return;
	}
	let off = () => {};
	shared.setCloseTracker({
		handler,
		stop() {
			off();
			session.stop();
		},
	});
	off = on(doc, "mousemove", handler);
	handler(leave);
}

/**
 * The trigger side of a popup's hover: forwards the trigger's pointer events, with what they hit,
 * to the popup's hover store, which decides. `options` is read whenever needed; its `popup` is the
 * one the trigger reads now, which a handle can change. `props` go on the trigger's element.
 */
export function useHoverTrigger(options: () => HoverTriggerOptions): HoverTrigger {
	// Value-compared views of the options an effect depends on: the effect re-runs when the value
	// changes, not when any signal the options object reads does.
	const popup = $derived(options().popup);
	const hover = new HoverTriggerInteraction<WebTypes>(options, {
		popup: () => popup,
		flush: flushSync,
	});
	const enabled = $derived(options().enabled);
	const isActiveTrigger = $derived(options().isActiveTrigger);
	const triggerElement = $derived(options().triggerElement);
	const enterOnMove = $derived(options().enterOnMove ?? false);
	const cancelOnMouseOut = $derived(options().cancelOnMouseOut ?? false);

	// The element the pointer travels to: the option's, else the popup's Positioner.
	function floatingOf(view: HoverPopupView<WebTypes>): Element | null {
		return (options().floatingElement ?? view.positionerElement) as Element | null;
	}

	function startEffects(): void {
		// Follows the popup's open changes while enabled: a close cancels this trigger's pending
		// delays and the safe polygon.
		$effect(() => {
			if (!enabled) {
				return;
			}
			return popup.events.on("openchange", (details: OpenChangeDetails<WebTypes>) =>
				hover.openChanged(details),
			);
		});

		// The pointer entering and leaving the trigger, on the element itself: neither event
		// bubbles.
		$effect(() => {
			const view = popup;
			const trigger = triggerElement ?? (isActiveTrigger ? view.anchorElement : null);
			if (!enabled || !isElement(trigger)) {
				return;
			}
			// The trigger the leave handler names is the one this listener was installed for.
			const ownTrigger = triggerElement;
			function onMouseEnter(event: MouseEvent) {
				hover.enter(event, resolveTarget(view, event));
			}
			function onMouseLeave(event: MouseEvent) {
				const session = hover.leave(event, {
					trigger: ownTrigger,
					side: options().safePolygonSide?.(target),
					intoEnabledTrigger: isInsideEnabledTrigger(event.relatedTarget, view.triggers),
					intoPopup: contains(floatingOf(view), elementOf(event.relatedTarget)),
					clientX: event.clientX,
					clientY: event.clientY,
				});
				if (session) {
					trackSafePolygon(view, session, event, () => floatingOf(view));
				}
			}
			// A store's element is an `Element` on the web; the trigger is an HTML element.
			const target = trigger as HTMLElement;
			const offs = [on(target, "mouseenter", onMouseEnter), on(target, "mouseleave", onMouseLeave)];
			if (enterOnMove) {
				offs.push(on(target, "mousemove", onMouseEnter, { once: true }));
			}
			if (cancelOnMouseOut) {
				offs.push(
					on(target, "mouseout", (event) => {
						if (!contains(target, elementOf(event.relatedTarget))) {
							view.hover?.cancelPendingOpen();
						}
					}),
				);
			}
			return () => {
				for (const off of offs) {
					off();
				}
			};
		});
	}

	function setPointerType(event: PointerEvent) {
		hover.pointerType(getPointerType(event));
	}

	startEffects();
	return {
		props: {
			onpointerdown: setPointerType,
			onpointerenter: setPointerType,
			onmousemove(event: MouseEvent) {
				if (!options().enabled) {
					return;
				}
				const view = popup;
				const trigger = event.currentTarget as Element;
				const overInactiveTrigger = isOverInactiveTrigger(
					view,
					view.anchorElement,
					trigger,
					event.target,
				);
				// Another trigger of a popup that blocks pointer input: only it and the popup take input.
				if (overInactiveTrigger) {
					const floating = floatingOf(view);
					blockPointerEventsOverTrigger(
						view,
						trigger as HTMLElement,
						floating as HTMLElement | null,
						options().mouseOnly,
					);
				}
				hover.move(
					event,
					{
						trigger,
						eventType: getInteractionEventType(event),
						overInactiveTrigger,
					},
					event.movementX,
					event.movementY,
				);
			},
		},
	};
}
