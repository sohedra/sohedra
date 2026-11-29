import {
	canSwipeFromScrollEdge,
	type SwipeDirection,
} from "@sohedra/primitives-core/foundation/gesture";
// Whether a press or touch may start Drawer's swipe: what it landed on (an interactive element,
// scrolling content), and, for a touch that waited, whether its scroll container is at its edge.
import type { Point } from "@sohedra/primitives-core/foundation/kernel";

import {
	findScrollableAncestor,
	getElementAtPoint,
	getScrollMetrics,
	type ScrollAxis,
} from "../../foundation/gesture/index.js";
import { closest, contains, getTarget, ownerDocument } from "../../foundation/kernel/index.js";
import {
	findGestureScrollTarget,
	isTouchLike,
	nativeOf,
	type SwipeMoveEvent,
} from "./drawer-swipe-dom.js";

const DEFAULT_IGNORE_SELECTOR = 'button,a,input,select,textarea,label,[role="button"]';

/** How the swipe reads a start. */
export interface SwipeStartRules {
	readonly axis: ScrollAxis;
	/** A touch inside scrolling content may start (it waited for the scroll edge). */
	readonly ignoreScrollable: boolean;
	readonly ignoreSelectorWhenTouch: boolean;
	readonly ignoreScrollableAncestors: boolean;
}

/** Whether a start is allowed, and whether it starts from scrolling content. */
export interface SwipeStartCheck {
	readonly allowed: boolean;
	readonly fromScrollable: boolean;
}

/** The element under `position` in the swiped element's root, else the event's target. */
function swipeTargetAt(
	element: HTMLElement | null,
	position: Point,
	event: SwipeMoveEvent,
): Element | null {
	return (
		getElementAtPoint(element?.getRootNode(), position.x, position.y) ??
		(getTarget(nativeOf(event)) as Element | null)
	);
}

/**
 * Whether a swipe may start at `position`: not a touch on scrolling content (unless it waited for
 * its edge), not on an interactive element, and (when asked) not inside a scroll container of the
 * swiped element.
 */
export function checkSwipeStart(
	event: SwipeMoveEvent,
	position: Point,
	element: HTMLElement | null,
	rules: SwipeStartRules,
): SwipeStartCheck {
	const touchLike = isTouchLike(event);
	const target = swipeTargetAt(element, position, event);
	const body = ownerDocument(element).body;
	const scrollTarget = touchLike && body ? findGestureScrollTarget(target, body, rules.axis) : null;
	if (scrollTarget && !rules.ignoreScrollable) {
		return { allowed: false, fromScrollable: false };
	}
	const fromScrollable = Boolean(scrollTarget && rules.ignoreScrollable);
	if (closest(target, DEFAULT_IGNORE_SELECTOR) && (!touchLike || rules.ignoreSelectorWhenTouch)) {
		return { allowed: false, fromScrollable };
	}
	if (
		rules.ignoreScrollableAncestors &&
		!rules.ignoreScrollable &&
		element &&
		target &&
		findScrollableAncestor(target, element, rules.axis) != null
	) {
		return { allowed: false, fromScrollable };
	}
	return { allowed: true, fromScrollable };
}

/**
 * For a touch that waited: whether its scroll container (one the swiped element contains, or one
 * that contains it) lets the swipe start from its edge (`true`), keeps scrolling (`false`), or
 * there is none (`null`).
 */
export function pendingScrollEdge(
	event: SwipeMoveEvent,
	position: Point,
	start: Point,
	element: HTMLElement,
	directions: readonly SwipeDirection[],
	axis: ScrollAxis,
): boolean | null {
	const body = ownerDocument(element).body;
	const scrollTarget = body
		? findGestureScrollTarget(swipeTargetAt(element, position, event), body, axis)
		: null;
	if (!scrollTarget || !(contains(element, scrollTarget) || contains(scrollTarget, element))) {
		return null;
	}
	return canSwipeFromScrollEdge(
		directions,
		{ x: position.x - start.x, y: position.y - start.y },
		getScrollMetrics(scrollTarget, "vertical"),
		getScrollMetrics(scrollTarget, "horizontal"),
	);
}
