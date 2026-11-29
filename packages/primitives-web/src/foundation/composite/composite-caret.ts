import type { CaretPosition } from "@sohedra/primitives-core/foundation/composite";
import type { TextDirection } from "@sohedra/primitives-core/foundation/kernel";

import { isHTMLElement, ownerWindow } from "../kernel/index.js";

/** Whether `element` is a text field with a caret: an `<input>` that has one, or a `<textarea>`. */
export function isNativeInput(
	element: EventTarget | null,
): element is HTMLInputElement | HTMLTextAreaElement {
	if (!isHTMLElement(element)) {
		return false;
	}
	if (element.tagName === "INPUT" && (element as HTMLInputElement).selectionStart != null) {
		return true;
	}
	return element.tagName === "TEXTAREA";
}

/** The caret of the text field a key comes from, or `null` for any other target. */
export function readCaret(target: EventTarget | null): CaretPosition | null {
	if (
		!isNativeInput(target) ||
		target.hasAttribute("disabled") ||
		target.getAttribute("aria-disabled") === "true"
	) {
		return null;
	}
	return {
		selectionStart: target.selectionStart,
		selectionEnd: target.selectionEnd,
		length: target.value.length,
		direction: () => readTextDirection(target),
	};
}

/**
 * A text field's own direction, from its computed style; `null` for `unicode-bidi: plaintext`,
 * where each paragraph resolves its own direction and the element's may describe another one.
 */
function readTextDirection(field: HTMLInputElement | HTMLTextAreaElement): TextDirection | null {
	const style = ownerWindow(field).getComputedStyle(field);
	if (style.unicodeBidi === "plaintext") {
		return null;
	}
	return style.direction === "rtl" ? "rtl" : "ltr";
}
