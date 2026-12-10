// Where focus is, as the toasts need to know it: whether an element shows keyboard focus, where
// focus is against an element of the toasts, and how focus goes back where it was.
import type { ToastFocusSource } from "@sohedra/primitives-core/toast";

import {
	activeElement,
	contains,
	isHTMLElement,
	ownerDocument,
	webPlatform,
	type WebTypes,
} from "../../foundation/kernel/index.js";

/** Whether `element` shows keyboard focus (`:focus-visible`); `true` where it can't be told. */
export function isFocusVisible(element: Element | null): boolean {
	if (!element) {
		return true;
	}
	try {
		return element.matches(":focus-visible");
	} catch {
		// A browser without the `:focus-visible` selector throws: every focus counts as visible.
		return true;
	}
}

/** Where focus is against `element` (the viewport, or a toast). */
export function readToastFocus(element: Element | null): ToastFocusSource<WebTypes> {
	const active = activeElement(ownerDocument(element));
	return { element: active, inside: contains(element, active), visible: isFocusVisible(active) };
}

/** Moves focus back to `element` without scrolling; to the body by blurring what has focus. */
export function returnToastFocus(element: Element): void {
	const doc = ownerDocument(element);
	if (element !== doc.body) {
		webPlatform.focus.focus(element, { preventScroll: true });
		return;
	}
	const active = activeElement(doc);
	if (isHTMLElement(active)) {
		active.blur();
	}
}
