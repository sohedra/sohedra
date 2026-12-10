// What only the page can tell about where an outside press landed: on something a press never
// dismisses for. Core decides the rest from the target.

import type { DismissPopupView } from "@sohedra/primitives-core/foundation/dismiss";

import {
	contains,
	getComputedStyle,
	getParentNode,
	getTarget,
	isElement,
	isHTMLElement,
	isLastTraversableNode,
	isShadowRoot,
	ownerDocument,
	type WebTypes,
} from "../kernel/index.js";
import { INERT_MARKER } from "../popup-base/index.js";

function isRootElement(element: Element) {
	return element.matches("html,body");
}

// A press on a scrollbar doesn't dismiss (touch never presses scrollbars).
function isScrollbarPress(event: MouseEvent | PointerEvent | TouchEvent, target: HTMLElement) {
	if ("touches" in event) {
		return false;
	}
	const lastTraversable = isLastTraversableNode(target);
	const style = getComputedStyle(target);
	const scrollRe = /auto|scroll/;
	const isScrollableX = lastTraversable || scrollRe.test(style.overflowX);
	const isScrollableY = lastTraversable || scrollRe.test(style.overflowY);
	const canScrollX =
		isScrollableX && target.clientWidth > 0 && target.scrollWidth > target.clientWidth;
	const canScrollY =
		isScrollableY && target.clientHeight > 0 && target.scrollHeight > target.clientHeight;
	const isRtl = style.direction === "rtl";
	const pressedVertical =
		canScrollY &&
		(isRtl
			? event.offsetX <= target.offsetWidth - target.clientWidth
			: event.offsetX > target.clientWidth);
	const pressedHorizontal = canScrollX && event.offsetY > target.clientHeight;
	return pressedVertical || pressedHorizontal;
}

/**
 * Whether a press outside the popup is one only the page knows never dismisses: on a third-party
 * element injected after the popup opened, or on a scrollbar. Core decides triggers and the
 * popup tree from the target.
 */
export function isIgnoredPressTarget(
	popup: DismissPopupView<WebTypes>,
	event: MouseEvent | PointerEvent | TouchEvent,
): boolean {
	const target = getTarget(event);
	const targetRoot = isElement(target) ? target.getRootNode() : null;
	const markers = Array.from(
		(isShadowRoot(targetRoot)
			? targetRoot
			: ownerDocument(popup.positionerElement)
		).querySelectorAll(`[${INERT_MARKER}]`),
	);

	let targetRootAncestor: Element | null = isElement(target) ? target : null;
	while (targetRootAncestor && !isLastTraversableNode(targetRootAncestor)) {
		const nextParent = getParentNode(targetRootAncestor);
		if (isLastTraversableNode(nextParent) || !isElement(nextParent)) {
			break;
		}
		targetRootAncestor = nextParent;
	}

	// A press on a third-party element injected after the popup opened doesn't dismiss.
	if (
		markers.length &&
		isElement(target) &&
		!isRootElement(target) &&
		!contains(target, popup.positionerElement) &&
		markers.every((marker) => !contains(targetRootAncestor, marker))
	) {
		return true;
	}

	return isHTMLElement(target) && isScrollbarPress(event, target);
}
