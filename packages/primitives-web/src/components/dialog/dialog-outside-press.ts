// Where an outside press of a dialog landed, as the dialog's store asks: the store decides whether
// it dismisses.
import type { DialogStore } from "@sohedra/primitives-core/dialog";

import { PORTAL_ATTRIBUTE } from "../../foundation/focus/index.js";
import { contains, getTarget, isElement, type WebTypes } from "../../foundation/kernel/index.js";

// A press with the main button, or a tap with exactly one finger (on `touchend`, the lifted one).
function isPrimaryPress(event: MouseEvent | TouchEvent): boolean {
	if ("button" in event && event.button !== 0) {
		return false;
	}
	if ("touches" in event) {
		if (event.type === "touchend") {
			return event.changedTouches.length === 1 && event.touches.length === 0;
		}
		return event.touches.length === 1;
	}
	return true;
}

// The element a press landed on. A press may target the document itself (Firefox on Windows sends
// such pointer events), which counts as its root element.
function targetElement(target: EventTarget | null): Element | null {
	if (isElement(target)) {
		return target;
	}
	return (target as Node | null)?.nodeType === 9 ? (target as Document).documentElement : null;
}

/**
 * Whether an outside press dismisses the dialog: the store's answer for where it landed (its own
 * backdrop, or an element around the popup that isn't a portal, such as a Viewport).
 */
export function isDialogDismissingPress(
	dialog: DialogStore<unknown, WebTypes>,
	event: MouseEvent | PointerEvent | TouchEvent,
): boolean {
	const target = targetElement(getTarget(event));
	return dialog.dismissesOnOutsidePress({
		primary: isPrimaryPress(event),
		hasBackdrop: dialog.hasBackdrop,
		onOwnBackdrop:
			target !== null &&
			(target === dialog.internalBackdropElement ||
				target === dialog.backdropElement ||
				(contains(target, dialog.popup.popupElement) && !target.hasAttribute(PORTAL_ATTRIBUTE))),
	});
}
