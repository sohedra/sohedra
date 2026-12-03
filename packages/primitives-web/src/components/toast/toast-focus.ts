// Where focus is, as the toasts need to know it: whether an element shows keyboard focus, and
// whether keyboard focus is inside the viewport when a toast closes.
import type { ToastFocusSource } from "@sohedra/primitives-core/toast";

import { activeElement, contains, ownerDocument } from "../../foundation/kernel/index.js";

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

/** Where focus is, as a closing toast needs to know: keyboard focus inside `viewport`. */
export function readToastFocus(viewport: Element | null): ToastFocusSource {
	if (!viewport) {
		return { keyboardFocusInViewport: false };
	}
	const active = activeElement(ownerDocument(viewport));
	return { keyboardFocusInViewport: contains(viewport, active) && isFocusVisible(active) };
}
