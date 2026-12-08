import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
// A press on a list popup's trigger on the web: it opens on `mousedown` (on `click` without a
// pointer), and a release outside the trigger and the popup closes what the press opened.
import type { ListTriggerPress } from "@sohedra/primitives-core/foundation/list";
import type { PopupView } from "@sohedra/primitives-core/foundation/popup";
import type { MouseEventHandler, PointerEventHandler } from "svelte/elements";

import {
	contains,
	createChangeEventDetails,
	getInteractionEventType,
	getTarget,
	isTypeableElement,
	isVirtualPointerEvent,
	ownerDocument,
	type Props,
	webScheduler,
	type WebTypes,
} from "../kernel/index.js";
import { isMouseWithinBounds } from "../popup/index.js";

/** What a list popup's trigger press reads. A part hands its stores over as they are. */
export interface ListTriggerPressView {
	readonly popup: PopupView<WebTypes>;
	readonly triggerElement: Element | null;
	/** The open state a press asks for, read when it starts. */
	pressOpen(press: ListTriggerPress): boolean;
	/** The release of a press that opened the popup: `outside` the trigger, its bounds and the popup. */
	releasePress(event: MouseEvent, source: { readonly outside: boolean }): unknown;
}

/** What `useListTriggerPress` returns. */
export interface ListTriggerPressProps {
	/** The press handlers, for an enabled trigger. */
	readonly press: Props;
	/** The `mousedown` that waits for the release of a press that opens the popup. */
	readonly release: Props;
}

/**
 * A list popup's trigger press. A mouse press waits a frame for focus to land on the trigger
 * before it opens (no `:focus-visible`), unless it is on a text field or a screen reader's; a
 * screen reader's press that opens focuses the trigger first, unless its default was prevented. A
 * click without a pointer (a key, a program) opens on `click`. Pending frames and listeners never
 * outlive the trigger.
 */
export function useListTriggerPress(view: ListTriggerPressView): ListTriggerPressProps {
	const popup = view.popup;
	// Local bookkeeping: the press's pointer type (`virtual` for a screen reader's), the pending
	// open of a mouse press, and the release listener of a press that opens.
	let pressType: string | undefined;
	let cancelPressFrame: (() => void) | null = null;
	let removeMouseUp: (() => void) | null = null;

	// The release of a press that opened the popup.
	function onDocumentMouseUp(event: MouseEvent) {
		removeMouseUp = null;
		const element = view.triggerElement as HTMLElement | null;
		const target = getTarget(event) as Element | null;
		view.releasePress(event, {
			outside:
				element !== null &&
				!contains(element, target) &&
				!contains(popup.positionerElement as Element | null, target) &&
				!isMouseWithinBounds(event, element),
		});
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
		const next = view.pressOpen({ press: "mousedown", isAnchor: popup.anchorElement === element });
		const target = getTarget(event) as Element | null;
		const typeable = isTypeableElement(target);
		const details = createChangeEventDetails(
			REASONS.triggerPress,
			event,
			(typeable ? target : element) as HTMLElement,
		);
		const source = { eventType: getInteractionEventType(event), keyboardClick: event.detail === 0 };
		if (typeable || pressType === "virtual") {
			// A screen reader moves focus to its cursor only after the press: without this, the popup
			// remembers the element focused before as where focus returns.
			if (!popup.open && !typeable && !event.defaultPrevented) {
				element.focus({ preventScroll: true });
			}
			popup.setOpen(next, details, source);
			return;
		}
		// Waits for focus to land on the trigger instead of preventing it (no `:focus-visible`).
		cancelPressFrame?.();
		cancelPressFrame = webScheduler.frame(() => {
			cancelPressFrame = null;
			popup.setOpen(next, details, source);
		});
	};
	const onclick: MouseEventHandler<HTMLElement> = (event) => {
		// A pointer press was handled on `mousedown`.
		if (pressType) {
			pressType = undefined;
			return;
		}
		const element = event.currentTarget;
		popup.setOpen(
			view.pressOpen({ press: "click", isAnchor: popup.anchorElement === element }),
			createChangeEventDetails(REASONS.triggerPress, event, element),
			{ eventType: getInteractionEventType(event), keyboardClick: event.detail === 0 },
		);
	};
	const onkeydown = () => {
		pressType = undefined;
	};

	const onmousedown: MouseEventHandler<HTMLElement> = (event) => {
		if (popup.open) {
			return;
		}
		const doc = ownerDocument(event.currentTarget);
		// Native and added now: a fast tap's release can come before any later listener would.
		removeMouseUp?.();
		doc.addEventListener("mouseup", onDocumentMouseUp, { once: true });
		removeMouseUp = () => doc.removeEventListener("mouseup", onDocumentMouseUp);
	};

	// A popup that closes stops waiting for the release of the press that opened it.
	$effect(() => {
		if (!popup.open) {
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
