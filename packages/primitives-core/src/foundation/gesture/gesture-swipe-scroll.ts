// Whether a touch inside scrolling content may swipe instead of scroll: a swipe takes over only
// at the content's scroll edge. Plain values in, plain values out; the platform measures.
import type { Point } from "../kernel/index.js";
import type { SwipeAxis, SwipeDirection } from "./gesture-swipe.js";

/** A scroll container's position on one axis: how far it is scrolled, and how far it can be. */
export interface ScrollMetrics {
	readonly offset: number;
	readonly max: number;
}

/**
 * Whether a swipe towards `direction` starts at the scroll edge it leaves from: scrolled to the
 * start for a swipe down or right, to the end for a swipe up or left.
 */
export function isAtSwipeStartEdge(
	metrics: ScrollMetrics,
	axis: SwipeAxis,
	direction: SwipeDirection,
): boolean {
	return dismissesFromStartEdge(direction, axis)
		? metrics.offset <= 0
		: metrics.offset >= metrics.max;
}

/** Whether a move of `delta` along `axis` goes towards `direction` from its scroll edge. */
export function canSwipeFromScrollEdgeOnMove(
	metrics: ScrollMetrics,
	axis: SwipeAxis,
	direction: SwipeDirection,
	delta: number,
): boolean {
	const towardDismiss = dismissesFromStartEdge(direction, axis) ? delta > 0 : delta < 0;
	return towardDismiss && isAtSwipeStartEdge(metrics, axis, direction);
}

function dismissesFromStartEdge(direction: SwipeDirection, axis: SwipeAxis): boolean {
	return axis === "vertical" ? direction === "down" : direction === "right";
}

/**
 * A pending touch's first move over scrolling content: whether it may start the swipe (`true`),
 * must leave the move to the scroll (`false`), or moved on no swipe axis (`null`). Towards the
 * start edge (down, right) it may when scrolled to the start; towards the end edge (up, left)
 * when scrolled to the end.
 */
export function canSwipeFromScrollEdge(
	directions: readonly SwipeDirection[],
	delta: Point,
	vertical: ScrollMetrics,
	horizontal: ScrollMetrics,
): boolean | null {
	const can = (value: number, metrics: ScrollMetrics, towardStart: boolean, towardEnd: boolean) =>
		(value > 0 && metrics.offset <= 0 && towardStart) ||
		(value < 0 && metrics.offset >= Math.max(0, metrics.max) && towardEnd);
	const up = directions.includes("up");
	const down = directions.includes("down");
	const left = directions.includes("left");
	const right = directions.includes("right");
	if ((up || down) && delta.y !== 0) {
		return can(delta.y, vertical, down, up);
	}
	if ((left || right) && delta.x !== 0) {
		return can(delta.x, horizontal, right, left);
	}
	return null;
}
