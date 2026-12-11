import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
// A press on a list popup's trigger on the web: it opens on `mousedown` (on `click` without a
// pointer), and a release outside the trigger and the popup closes what the press opened.
import type { MouseEventHandler, PointerEventHandler } from "svelte/elements";

import { rootOwnerIdOf } from "../focus/index.js";
import {
	contains,
	createChangeEventDetails,
	getInteractionEventType,
	getPointerType,
	getTarget,
	isTypeableElement,
	isVirtualPointerEvent,
	ownerDocument,
	ownerWindow,
	webScheduler,
} from "../kernel/index.js";
import { isMouseWithinBounds } from "../popup/index.js";
import type { ListTriggerPressView, ListTriggerPressProps } from "./list-types.js";

/**
 * A list popup's trigger press. A mouse press waits a frame for focus to land on the trigger
 * before it opens (no `:focus-visible`), unless it is on a text field or a screen reader's; a
 * screen reader's press that opens focuses the trigger first, unless its default was prevented. A
 * click without a pointer (a key, a program) opens on `click`. Pending frames and listeners never
 * outlive the trigger.
 */
export function useListTriggerPress(view: ListTriggerPressView): ListTriggerPressProps {
	const gesture = view.gesture;
	// Local bookkeeping: the press's pointer type (`virtual` for a screen reader's), the pending
	// open of a mouse press, whether the next `click` ends a press that acted, and the release
	// listener of a press that opens.
	let pressType: string | undefined;
	let cancelPressFrame: (() => void) | null = null;
	let ignoreClick = false;
	let removeMouseUp: (() => void) | null = null;

	// Whether the release `event` is outside the trigger, its bounds and the popup.
	function isOutside(event: MouseEvent, target: Element | null): boolean {
		const element = view.triggerElement as HTMLElement | null;
		return (
			element !== null &&
			!contains(element, target) &&
			!contains(view.popup.positionerElement as Element | null, target) &&
			!isMouseWithinBounds(event, element)
		);
	}

	// The release of a press that opened the popup.
	function onDocumentMouseUp(event: MouseEvent) {
		removeMouseUp = null;
		const target = getTarget(event) as Element | null;
		view.releasePress?.(event, { outside: isOutside(event, target) });
	}

	// The release a menu's gesture awaits.
	function onWindowMouseUp(event: MouseEvent) {
		removeMouseUp = null;
		if (view.triggerElement === null) {
			return;
		}
		const element = view.triggerElement as HTMLElement;
		const target = getTarget(event) as Element | null;
		gesture?.released(event, {
			insideTriggerOrPopup:
				contains(element, target) ||
				contains(view.popup.positionerElement as Element | null, target),
			withinTriggerBounds: isMouseWithinBounds(event, element),
			rootOwnerId: rootOwnerIdOf(target),
		});
	}

	// Waits for the release on the window: it runs after every handler on the document.
	function awaitWindowRelease(win: Window): void {
		removeMouseUp?.();
		// Native: a one-shot listener (`once`), which `on` doesn't take.
		win.addEventListener("mouseup", onWindowMouseUp, { once: true });
		removeMouseUp = () => win.removeEventListener("mouseup", onWindowMouseUp);
	}

	const onpointerdown: PointerEventHandler<HTMLElement> = (event) => {
		const mouseLike = event.pointerType === "mouse" || event.pointerType === "pen";
		pressType = mouseLike && isVirtualPointerEvent(event) ? "virtual" : event.pointerType;
	};
	const onpressdown: MouseEventHandler<HTMLElement> = (event) => {
		if (event.button !== 0) {
			return;
		}
		const element = event.currentTarget;
		if (gesture?.ignoresClick()) {
			ignoreClick = true;
			// Native: a one-shot listener (`once`), which `on` doesn't take.
			ownerDocument(element).addEventListener("click", () => (ignoreClick = false), {
				once: true,
			});
		}
		if (gesture && gesture.pressEvent() !== "mousedown") {
			return;
		}
		const next = view.pressOpen({
			press: "mousedown",
			isAnchor: view.popup.anchorElement === element,
		});
		if (next === null) {
			return;
		}
		const target = getTarget(event) as Element | null;
		const typeable = isTypeableElement(target);
		const details = createChangeEventDetails(
			REASONS.triggerPress,
			event,
			(typeable ? target : (view.changeTrigger?.(element) ?? element)) as HTMLElement,
		);
		const source = { eventType: getInteractionEventType(event), keyboardClick: event.detail === 0 };
		if (typeable || pressType === "virtual") {
			// A screen reader moves focus to its cursor only after the press: without this, the popup
			// remembers the element focused before as where focus returns.
			if (!view.popup.open && !typeable && !event.defaultPrevented) {
				element.focus({ preventScroll: true });
			}
			view.popup.setOpen(next, details, source);
			return;
		}
		// Waits for focus to land on the trigger instead of preventing it (no `:focus-visible`).
		cancelPressFrame?.();
		cancelPressFrame = webScheduler.frame(() => {
			cancelPressFrame = null;
			view.popup.setOpen(next, details, source);
		});
	};
	const onclick: MouseEventHandler<HTMLElement> = (event) => {
		const pressed = pressType;
		pressType = undefined;
		// The click ends a press that acted on `mousedown`, or one the gesture ignores.
		if (ignoreClick) {
			ignoreClick = false;
			return;
		}
		if (pressed && (gesture?.pressEvent() ?? "mousedown") === "mousedown") {
			return;
		}
		const element = event.currentTarget;
		const next = view.pressOpen({ press: "click", isAnchor: view.popup.anchorElement === element });
		if (next === null) {
			return;
		}
		view.popup.setOpen(
			next,
			createChangeEventDetails(
				REASONS.triggerPress,
				event,
				view.changeTrigger?.(element) ?? element,
			),
			{
				eventType: getInteractionEventType(event),
				keyboardClick: event.detail === 0,
				pointerType: event instanceof PointerEvent ? getPointerType(event) : undefined,
			},
		);
	};
	const onkeydown = () => {
		pressType = undefined;
	};

	const onmousedown: MouseEventHandler<HTMLElement> = (event) => {
		if (gesture) {
			if (gesture.pressBegan()) {
				awaitWindowRelease(ownerWindow(event.currentTarget));
			}
			return;
		}
		if (view.popup.open) {
			return;
		}
		const doc = ownerDocument(event.currentTarget);
		// Native and added now: a fast tap's release can come before any later listener would.
		removeMouseUp?.();
		doc.addEventListener("mouseup", onDocumentMouseUp, { once: true });
		removeMouseUp = () => doc.removeEventListener("mouseup", onDocumentMouseUp);
	};

	// A popup a hover opened awaits a release too: one outside it cancels the opening.
	$effect(() => {
		if (!gesture?.awaitsRelease) {
			return;
		}
		awaitWindowRelease(ownerWindow(view.triggerElement));
		return () => {
			removeMouseUp?.();
			removeMouseUp = null;
		};
	});
	// A popup that closes stops waiting for the release of the press that opened it; a gesture
	// still hears it, to end.
	$effect(() => {
		if (!gesture && !view.popup.open) {
			removeMouseUp?.();
			removeMouseUp = null;
		}
	});
	// Pending frames and listeners never outlive the trigger.
	$effect(() => () => {
		cancelPressFrame?.();
		removeMouseUp?.();
	});

	return {
		press: { onpointerdown, onmousedown: onpressdown, onclick, onkeydown },
		release: { onmousedown },
	};
}
