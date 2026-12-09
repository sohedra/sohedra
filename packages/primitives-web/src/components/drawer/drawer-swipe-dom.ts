import type { SwipeDirection } from "@sohedra/primitives-core/foundation/gesture";
// DOM facts Drawer's swipe reads and the drag it writes: pointer positions, the element under a
// point, scroll containers that keep a touch, and the frozen drag styles.
import type { Point } from "@sohedra/primitives-core/foundation/kernel";

import {
	findScrollableTouchTarget,
	type ScrollAxis,
	SWIPE_IGNORE_ATTRIBUTE,
} from "../../foundation/gesture/index.js";
import { closest, ownerDocument } from "../../foundation/kernel/index.js";

/** Elements that hand touch drags along one axis to themselves. */
export const AXIS_SWIPE_IGNORE_SELECTORS: Readonly<Record<ScrollAxis, string>> = {
	horizontal: `[${SWIPE_IGNORE_ATTRIBUTE}="x"]`,
	vertical: `[${SWIPE_IGNORE_ATTRIBUTE}="y"]`,
};

/** A touch move the Viewport claimed in a capture listener, fed to the swipe directly. */
export interface NativeTouchMove {
	readonly touches: TouchList;
	readonly currentTarget: HTMLElement;
	readonly nativeEvent: TouchEvent;
	readonly defaultPrevented: boolean;
	readonly timeStamp: number;
}

export type SwipeStartEvent = PointerEvent | TouchEvent;
export type SwipeMoveEvent = PointerEvent | TouchEvent | NativeTouchMove;

/** The one direction a swipe runs in, if it has only one. */
export function primaryDirectionOf(
	directions: readonly SwipeDirection[],
): SwipeDirection | undefined {
	return directions.length === 1 ? directions[0] : undefined;
}

/** The axis a swipe's directions run along. */
export function axisOf(directions: readonly SwipeDirection[]): ScrollAxis {
	return directions.some((direction) => direction === "left" || direction === "right")
		? "horizontal"
		: "vertical";
}

/** The native event behind a swipe event. */
export function nativeOf(event: SwipeMoveEvent): PointerEvent | TouchEvent {
	return "nativeEvent" in event ? event.nativeEvent : event;
}

/** Whether a swipe event is a touch (a touch event or a touch pointer). */
export function isTouchLike(event: SwipeMoveEvent): boolean {
	return "touches" in event || event.pointerType === "touch";
}

/** Where the primary pointer or first touch is, or `null` for a touch with no touches left. */
export function primaryPosition(event: SwipeMoveEvent): Point | null {
	if ("touches" in event) {
		const touch = event.touches[0];
		return touch ? { x: touch.clientX, y: touch.clientY } : null;
	}
	return { x: event.clientX, y: event.clientY };
}

/**
 * The scroll container a touch on `target` scrolls along `axis` within `root`. The page scroller
 * doesn't count: the swiped element is positioned against the viewport.
 */
export function findGestureScrollTarget(
	target: EventTarget | null,
	root: HTMLElement,
	axis: ScrollAxis,
): HTMLElement | null {
	const scrollTarget = findScrollableTouchTarget(target, root, axis);
	const doc = ownerDocument(scrollTarget);
	return scrollTarget === doc.body || scrollTarget === doc.documentElement ? null : scrollTarget;
}

/**
 * Whether a touch competes with a gesture along `crossAxis`: a scroll container of `target` within
 * `root` along it, or that axis's swipe-ignore value at the point.
 */
export function hasCrossAxisGestureTarget(
	target: EventTarget | null,
	elementAtPoint: Element | null,
	root: HTMLElement,
	crossAxis: ScrollAxis,
): boolean {
	return (
		findGestureScrollTarget(target, root, crossAxis) != null ||
		closest(elementAtPoint, AXIS_SWIPE_IGNORE_SELECTORS[crossAxis]) != null
	);
}
