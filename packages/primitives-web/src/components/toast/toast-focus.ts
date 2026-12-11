// Focus as the toasts need it: whether an element shows keyboard focus, and how focus goes back
// where it was.
import {
	activeElement,
	isHTMLElement,
	ownerDocument,
	webPlatform,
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

/**
 * Moves focus back to `element` without scrolling; to the body by blurring what has focus. Returns
 * whether focus went there.
 */
export function returnToastFocus(element: Element): boolean {
	const doc = ownerDocument(element);
	if (element !== doc.body) {
		webPlatform.focus.focus(element, { preventScroll: true });
	} else {
		const active = activeElement(doc);
		if (isHTMLElement(active)) {
			active.blur();
		}
	}
	return activeElement(doc) === element;
}
