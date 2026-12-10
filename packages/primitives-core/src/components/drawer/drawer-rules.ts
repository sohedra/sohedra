import { canSwipeFromScrollEdgeOnMove } from "../../foundation/gesture/gesture-swipe-scroll.js";
import { getDisplacement } from "../../foundation/gesture/gesture-swipe.js";
import type { ScrollMetrics, SwipeAxis, SwipeDirection } from "../../foundation/gesture/index.js";
// Drawer's own decisions, as pure functions in four groups below: snap points, a released swipe,
// Drawer.SwipeArea's gesture and touch arbitration. No reactive state, so any thread can call them.
import type { Point } from "../../foundation/kernel/index.js";
import { clamp } from "../../foundation/number/number-range.js";
import type { DrawerSnapPoint } from "./drawer-types.js";

// Snap points: their heights and offsets in a measured viewport, and the drag math over them.
// Plain values in, plain values out (the drag math runs on every move).

/** A snap point placed in the viewport: its height and how far the popup moves down to show it. */
export interface ResolvedDrawerSnapPoint {
	readonly value: DrawerSnapPoint;
	readonly height: number;
	readonly offset: number;
}

/** What snap points are resolved against: the measured viewport, popup and root font size. */
export interface SnapPointMeasurements {
	readonly viewportHeight: number;
	readonly popupHeight: number;
	readonly rootFontSize: number;
}

/** The distance between the two lowest snap point offsets, for the backdrop's progress. */
export interface SnapPointRange {
	readonly minOffset: number;
	readonly range: number;
}

/**
 * The vertical swipe movement from a snap point: square-root damping once the drag overshoots
 * the fully open edge, so the popup resists travelling past it.
 */
export function getSnapPointSwipeMovement(baseOffset: number, movement: number): number {
	const nextOffset = baseOffset + movement;
	if (nextOffset >= 0) {
		return movement;
	}
	return -Math.sqrt(-nextOffset) - baseOffset;
}

/** A snap point's height in pixels, or `null` when it can't be resolved. */
function resolveSnapPointValue(
	snapPoint: DrawerSnapPoint,
	viewportHeight: number,
	rootFontSize: number,
): number | null {
	if (!Number.isFinite(viewportHeight) || viewportHeight <= 0) {
		return null;
	}
	if (typeof snapPoint === "number") {
		if (!Number.isFinite(snapPoint)) {
			return null;
		}
		return snapPoint <= 1 ? clamp(snapPoint, 0, 1) * viewportHeight : snapPoint;
	}
	const trimmed = snapPoint.trim();
	const value = Number.parseFloat(trimmed);
	if (trimmed.endsWith("px")) {
		return Number.isFinite(value) ? value : null;
	}
	if (trimmed.endsWith("rem")) {
		return Number.isFinite(value) ? value * rootFontSize : null;
	}
	return null;
}

/** The index of the value closest to `target`, or `-1` when there are none. */
export function closestSnapPointIndex(values: readonly number[], target: number): number {
	let closestIndex = -1;
	let closestDistance = Infinity;
	for (let index = 0; index < values.length; index += 1) {
		const distance = Math.abs(values[index] - target);
		if (distance < closestDistance) {
			closestDistance = distance;
			closestIndex = index;
		}
	}
	return closestIndex;
}

/**
 * The snap points placed in the viewport, capped at the popup's height. Of points within 1px of
 * each other the last one given wins. Empty until both the viewport and the popup are measured.
 */
export function resolveSnapPoints(
	snapPoints: readonly DrawerSnapPoint[] | undefined,
	measurements: SnapPointMeasurements,
): ResolvedDrawerSnapPoint[] {
	const { viewportHeight, popupHeight, rootFontSize } = measurements;
	if (!snapPoints || snapPoints.length === 0 || viewportHeight <= 0 || popupHeight <= 0) {
		return [];
	}
	const maxHeight = Math.min(popupHeight, viewportHeight);
	const resolved: ResolvedDrawerSnapPoint[] = [];
	for (const value of snapPoints) {
		const height = resolveSnapPointValue(value, viewportHeight, rootFontSize);
		if (height !== null) {
			const clamped = clamp(height, 0, maxHeight);
			resolved.push({ value, height: clamped, offset: Math.max(0, popupHeight - clamped) });
		}
	}
	if (resolved.length <= 1) {
		return resolved;
	}
	const deduped: ResolvedDrawerSnapPoint[] = [];
	const seenHeights: number[] = [];
	for (let index = resolved.length - 1; index >= 0; index -= 1) {
		const point = resolved[index];
		if (!seenHeights.some((height) => Math.abs(height - point.height) <= 1)) {
			seenHeights.push(point.height);
			deduped.push(point);
		}
	}
	return deduped.reverse();
}

/**
 * The resolved snap point the active one is: the one with its value, else the closest by height
 * (a controlled value that isn't one of the snap points).
 */
export function resolveActiveSnapPoint(
	active: DrawerSnapPoint | null,
	resolved: readonly ResolvedDrawerSnapPoint[],
	measurements: SnapPointMeasurements,
): ResolvedDrawerSnapPoint | undefined {
	if (active === null) {
		return undefined;
	}
	const exact = resolved.find((point) => Object.is(point.value, active));
	if (exact) {
		return exact;
	}
	const { viewportHeight, popupHeight, rootFontSize } = measurements;
	const height = resolveSnapPointValue(active, viewportHeight, rootFontSize);
	if (height === null) {
		return undefined;
	}
	const clamped = clamp(height, 0, Math.min(popupHeight, viewportHeight));
	return resolved[
		closestSnapPointIndex(
			resolved.map((point) => point.height),
			clamped,
		)
	];
}

/** The two lowest offsets' distance, for two or more snap points of a vertical drawer. */
export function getSnapPointRange(
	resolved: readonly ResolvedDrawerSnapPoint[],
	vertical: boolean,
): SnapPointRange | null {
	if (resolved.length < 2 || !vertical) {
		return null;
	}
	const offsets = resolved.map((point) => point.offset).sort((a, b) => a - b);
	return { minOffset: offsets[0], range: offsets[1] - offsets[0] };
}

/** How far an offset is from the lowest snap point towards the next one, from 0 to 1. */
export function snapPointOffsetProgress(range: SnapPointRange, offset: number): number {
	return clamp((offset - range.minOffset) / range.range, 0, 1);
}

// What a released drawer swipe does: dismiss, settle on a snap point, or snap back; and how fast
// a dismissing release finishes. Plain values in, plain values out.

/** The smallest swipe (px) that counts: the dismiss threshold's floor, and a nested swipe's start. */
export const MIN_SWIPE_THRESHOLD = 10;
const FAST_SWIPE_VELOCITY = 0.5;
const SNAP_VELOCITY_THRESHOLD = 0.5;
const SNAP_VELOCITY_MULTIPLIER = 300;
const MAX_SNAP_VELOCITY = 4;
const MIN_SWIPE_RELEASE_VELOCITY = 0.2;
const MAX_SWIPE_RELEASE_VELOCITY = 4;
const MIN_SWIPE_RELEASE_DURATION_MS = 80;
const MAX_SWIPE_RELEASE_DURATION_MS = 360;
const MIN_SWIPE_RELEASE_SCALAR = 0.1;
const MAX_SWIPE_RELEASE_SCALAR = 1;

/** The distance (px) a drag must pass to dismiss: half the popup's size, at least 10px. */
export function getBaseSwipeThreshold(size: number): number {
	return Math.max(size * 0.5, MIN_SWIPE_THRESHOLD);
}

/** A released swipe, as the gesture measured it. */
export interface DrawerReleaseGesture {
	/** The direction the swipe set out in (none when it moved along no allowed direction). */
	readonly direction: SwipeDirection | undefined;
	readonly deltaX: number;
	readonly deltaY: number;
	/** The gesture's average velocity (px/ms). */
	readonly velocityX: number;
	readonly velocityY: number;
	/** The velocity at the release (px/ms). */
	readonly releaseVelocityX: number;
	readonly releaseVelocityY: number;
}

/** The drawer a swipe was released on. */
export interface DrawerReleaseInput extends DrawerReleaseGesture {
	readonly swipeDirection: SwipeDirection;
	/** The popup's size along the swipe direction (px). */
	readonly popupSize: number;
	/** Whether the drawer has snap points (`snapPoints` given and not empty). */
	readonly hasSnapPoints: boolean;
	readonly popupHeight: number;
	readonly snapPoints: readonly ResolvedDrawerSnapPoint[];
	readonly activeSnapPointOffset: number | null;
	readonly snapToSequentialPoints: boolean;
}

/**
 * What a release does:
 * - `default`: the gesture decides (a changed mind snaps back, a swipe past the threshold
 *   dismisses);
 * - `settle`: snap back, staying open;
 * - `close`: dismiss in `direction`;
 * - `snap`: settle on `point`;
 * - `close-from-snap`: dismiss from the snap points (settling in place when the change to no snap
 *   point is canceled). A gesture that set out in no direction (a mostly sideways flick) never
 *   dismisses from the snap points: it settles on the snap point it would have closed from.
 */
export type DrawerReleaseDecision =
	| { readonly type: "default" }
	| { readonly type: "settle" }
	| { readonly type: "close"; readonly direction: SwipeDirection }
	| { readonly type: "snap"; readonly point: ResolvedDrawerSnapPoint }
	| { readonly type: "close-from-snap" };

/** Decides what a released drawer swipe does. */
export function decideDrawerRelease(facts: DrawerReleaseInput): DrawerReleaseDecision {
	const { direction, deltaX, deltaY, swipeDirection } = facts;
	if (!facts.hasSnapPoints) {
		if (!direction) {
			return { type: "default" };
		}
		const delta = getDisplacement(direction, deltaX, deltaY);
		if (delta <= 0) {
			return { type: "settle" };
		}
		if (getDisplacement(direction, facts.velocityX, facts.velocityY) >= FAST_SWIPE_VELOCITY) {
			return { type: "close", direction };
		}
		return delta > getBaseSwipeThreshold(facts.popupSize)
			? { type: "close", direction }
			: { type: "settle" };
	}
	if (swipeDirection !== "down" && swipeDirection !== "up") {
		return { type: "default" };
	}
	if (!facts.popupHeight) {
		return { type: "settle" };
	}
	if (facts.snapPoints.length === 0) {
		return { type: "default" };
	}
	return decideSnapRelease(facts);
}

function decideSnapRelease(facts: DrawerReleaseInput): DrawerReleaseDecision {
	const down = facts.swipeDirection === "down";
	const { popupHeight, snapPoints } = facts;
	const dragDelta = down ? facts.deltaY : -facts.deltaY;
	const dragDirection = Math.sign(dragDelta);
	let velocity = down ? facts.releaseVelocityY : -facts.releaseVelocityY;
	if (dragDirection !== 0 && Math.abs(dragDelta) >= MIN_SWIPE_THRESHOLD) {
		const velocityDirection = Math.sign(velocity);
		if (velocityDirection !== 0 && velocityDirection !== dragDirection) {
			// Ignore touch reversals that would otherwise flip the snap decision.
			velocity = down ? facts.velocityY : -facts.velocityY;
		}
	}

	const currentOffset = facts.activeSnapPointOffset ?? 0;
	const dragTargetOffset = clamp(currentOffset + dragDelta, 0, popupHeight);
	const velocityOffset =
		Math.abs(velocity) >= SNAP_VELOCITY_THRESHOLD
			? clamp(velocity, -MAX_SNAP_VELOCITY, MAX_SNAP_VELOCITY) * SNAP_VELOCITY_MULTIPLIER
			: 0;
	const targetOffset = facts.snapToSequentialPoints
		? dragTargetOffset
		: clamp(dragTargetOffset + velocityOffset, 0, popupHeight);

	if (facts.snapToSequentialPoints) {
		const ordered = [...snapPoints].sort((first, second) => first.offset - second.offset);
		const offsets = ordered.map((point) => point.offset);
		const currentIndex = closestSnapPointIndex(offsets, currentOffset);
		let target = ordered[closestSnapPointIndex(offsets, targetOffset)];
		let effectiveTargetOffset = targetOffset;
		const velocityDirection = Math.sign(velocity);
		const advances =
			dragDirection !== 0 &&
			velocityDirection === dragDirection &&
			Math.abs(velocity) >= SNAP_VELOCITY_THRESHOLD;
		if (advances) {
			const adjacentIndex = clamp(currentIndex + dragDirection, 0, ordered.length - 1);
			if (adjacentIndex !== currentIndex) {
				const adjacent = ordered[adjacentIndex];
				const forceAdjacent =
					dragDirection > 0 ? targetOffset < adjacent.offset : targetOffset > adjacent.offset;
				if (forceAdjacent) {
					target = adjacent;
					effectiveTargetOffset = adjacent.offset;
				}
			} else if (dragDirection > 0) {
				return closeFromSnapPoints(facts, target);
			}
		}
		if (
			Math.abs(effectiveTargetOffset - popupHeight) <
			Math.abs(effectiveTargetOffset - target.offset)
		) {
			return closeFromSnapPoints(facts, target);
		}
		return { type: "snap", point: target };
	}

	const closest =
		snapPoints[
			closestSnapPointIndex(
				snapPoints.map((point) => point.offset),
				targetOffset,
			)
		];
	if (velocity >= FAST_SWIPE_VELOCITY && dragDelta > 0) {
		return closeFromSnapPoints(facts, closest);
	}
	if (Math.abs(targetOffset - popupHeight) < Math.abs(targetOffset - closest.offset)) {
		return closeFromSnapPoints(facts, closest);
	}
	return { type: "snap", point: closest };
}

function closeFromSnapPoints(
	facts: DrawerReleaseInput,
	fallback: ResolvedDrawerSnapPoint,
): DrawerReleaseDecision {
	return facts.direction ? { type: "close-from-snap" } : { type: "snap", point: fallback };
}

/**
 * How fast a dismissing release finishes, as a scalar (0.1 to 1) of the exit transition's
 * duration (`--drawer-swipe-strength`): the distance left to travel over the release velocity.
 * `null` (the full duration) when there is no distance left or the release was slow.
 */
export function getSwipeReleaseStrength(
	direction: SwipeDirection,
	size: number,
	snapPointBaseOffset: number,
	gesture: DrawerReleaseGesture,
): number | null {
	if (size <= 0) {
		return null;
	}
	const travelled =
		snapPointBaseOffset + getDisplacement(direction, gesture.deltaX, gesture.deltaY);
	const remaining = Math.max(0, size - travelled);
	if (remaining <= 0) {
		return null;
	}
	const release = getDisplacement(direction, gesture.releaseVelocityX, gesture.releaseVelocityY);
	const velocity =
		Math.abs(release) > 0
			? release
			: getDisplacement(direction, gesture.velocityX, gesture.velocityY);
	if (velocity <= MIN_SWIPE_RELEASE_VELOCITY) {
		return null;
	}
	const clampedVelocity = clamp(velocity, MIN_SWIPE_RELEASE_VELOCITY, MAX_SWIPE_RELEASE_VELOCITY);
	const duration = clamp(
		remaining / clampedVelocity,
		MIN_SWIPE_RELEASE_DURATION_MS,
		MAX_SWIPE_RELEASE_DURATION_MS,
	);
	const normalized =
		(duration - MIN_SWIPE_RELEASE_DURATION_MS) /
		(MAX_SWIPE_RELEASE_DURATION_MS - MIN_SWIPE_RELEASE_DURATION_MS);
	return (
		MIN_SWIPE_RELEASE_SCALAR + normalized * (MAX_SWIPE_RELEASE_SCALAR - MIN_SWIPE_RELEASE_SCALAR)
	);
}

// Drawer.SwipeArea's gesture: where a drawer being swiped open is drawn, and whether the release
// opens it. Plain values in, plain values out.

/** How much of the popup's size a swipe must open it by. */
const DEFAULT_SWIPE_OPEN_RATIO = 0.5;
/** The release velocity (px/ms) that opens a drawer whatever the distance. */
const VELOCITY_THRESHOLD = 0.1;
/** The distance (px) that opens it when the popup has no size yet. */
const FALLBACK_SWIPE_OPEN_THRESHOLD = 40;
/** How far (px) a swipe must move before it opens the drawer. */
export const MIN_SWIPE_START_DISTANCE = 1;

export const OPPOSITE_SWIPE_DIRECTION: Readonly<Record<SwipeDirection, SwipeDirection>> = {
	up: "down",
	down: "up",
	left: "right",
	right: "left",
};

/** Whether a direction swipes along the horizontal axis. */
export function isHorizontalSwipe(direction: SwipeDirection): boolean {
	return direction === "left" || direction === "right";
}

/**
 * Where the closed popup sits from its open position (px): its size, or less when its resting
 * transform already shows part of it.
 */
export function resolveClosedOffset(size: number | null, transformOffset: number): number | null {
	if (size == null) {
		return null;
	}
	if (Number.isFinite(transformOffset) && Math.abs(transformOffset) > 0.5) {
		return Math.min(size, Math.abs(transformOffset));
	}
	return size;
}

/** A drawer being swiped open: its swipe movement and how far open it is. */
export interface SwipeAreaMovement {
	readonly x: number;
	readonly y: number;
	/** How far open the popup is, from 0 to 1. */
	readonly openProgress: number;
	/** The backdrop's `--drawer-swipe-progress`: 1 while closed, 0 once fully open. */
	readonly backdropProgress: number;
}

/**
 * The popup's swipe movement for a drag of `delta` towards `openDirection`: what is left of the
 * closed offset, with square-root damping past fully open.
 */
export function swipeAreaMovement(
	openDirection: SwipeDirection,
	deltaX: number,
	deltaY: number,
	closedOffset: number,
): SwipeAreaMovement {
	const dismissDirection = OPPOSITE_SWIPE_DIRECTION[openDirection];
	const displacement = Math.max(0, getDisplacement(openDirection, deltaX, deltaY));
	const damped =
		displacement > closedOffset
			? closedOffset + Math.sqrt(displacement - closedOffset)
			: displacement;
	const sign = dismissDirection === "left" || dismissDirection === "up" ? -1 : 1;
	const movement = (closedOffset - damped) * sign;
	const horizontal = isHorizontalSwipe(dismissDirection);
	const openProgress = clamp(displacement / closedOffset, 0, 1);
	return {
		x: horizontal ? movement : 0,
		y: horizontal ? 0 : movement,
		openProgress,
		backdropProgress: clamp(1 - openProgress, 0, 1),
	};
}

/** The distance (px) a release must open the drawer by: half the popup, or 40px unmeasured. */
export function swipeOpenThreshold(popupSize: number | null): number {
	return popupSize == null ? FALLBACK_SWIPE_OPEN_THRESHOLD : popupSize * DEFAULT_SWIPE_OPEN_RATIO;
}

/** What the swipe area knows at a release. */
export interface SwipeAreaReleaseInput {
	readonly openDirection: SwipeDirection;
	/** The direction the swipe set out in. */
	readonly direction: SwipeDirection | undefined;
	readonly deltaX: number;
	readonly deltaY: number;
	readonly releaseVelocityX: number;
	readonly releaseVelocityY: number;
	readonly threshold: number;
	readonly disabled: boolean;
}

/** Whether a release opens the drawer: towards it, far enough or fast enough. */
export function swipeAreaOpens(facts: SwipeAreaReleaseInput): boolean {
	const { openDirection } = facts;
	const displacement = getDisplacement(openDirection, facts.deltaX, facts.deltaY);
	const velocity = getDisplacement(openDirection, facts.releaseVelocityX, facts.releaseVelocityY);
	return (
		facts.direction === openDirection &&
		(displacement >= facts.threshold || velocity >= VELOCITY_THRESHOLD) &&
		!facts.disabled
	);
}

// A touch on a drawer that also lands on something moving along the other axis (a horizontal
// scroller in a bottom sheet): which of the two the gesture belongs to. Plain values in, plain
// values out (it runs on every touch move).

const AXIS_LOCK_SLOP = 6;
const AXIS_LOCK_BIAS = 2;

/** A drawer touch from its start, as the arbitration reads it. */
export interface DrawerTouchAxisTrack {
	/** Where the touch started. */
	readonly start: Point;
	/** Whether it started on a cross-axis scroller or a cross-axis swipe-ignore element. */
	readonly hasCrossAxisGestureTarget: boolean;
	/** Whether the swipe may run: decided at a scroll edge (`null` until then). */
	readonly allowSwipe: boolean | null;
	/** Whether the cross axis won: the browser scrolls natively. */
	readonly preserveNativeCrossAxisScroll: boolean;
	/** Whether the drawer's axis won. */
	readonly drawerAxisAttributed: boolean;
}

/** The arbitration of one move: whether to leave it alone, and the touch's state after it. */
export interface TouchAxisArbitration<S extends DrawerTouchAxisTrack> {
	readonly yieldMove: boolean;
	readonly state: S;
}

/**
 * Arbitrates a touch move between the drawer swipe and a cross-axis gesture. `yieldMove` is
 * `true` when the move must be left alone: the cross axis won, or neither axis passed the slop
 * yet (on iOS, preventing the first cancelable move cancels native scrolling for the whole
 * gesture). A move the browser can't cancel is already a native scroll.
 */
export function arbitrateTouchAxis<S extends DrawerTouchAxisTrack>(
	state: S,
	point: Point,
	cancelable: boolean,
	vertical: boolean,
): TouchAxisArbitration<S> {
	if (state.preserveNativeCrossAxisScroll) {
		return { yieldMove: true, state };
	}
	// Attribution happens once per gesture.
	if (state.drawerAxisAttributed || state.allowSwipe === true || !state.hasCrossAxisGestureTarget) {
		return { yieldMove: false, state };
	}
	if (!cancelable) {
		return { yieldMove: true, state: { ...state, preserveNativeCrossAxisScroll: true } };
	}
	const deltaX = Math.abs(point.x - state.start.x);
	const deltaY = Math.abs(point.y - state.start.y);
	const drawerAxis = vertical ? deltaY : deltaX;
	const crossAxis = vertical ? deltaX : deltaY;
	if (crossAxis >= AXIS_LOCK_SLOP && crossAxis > drawerAxis + AXIS_LOCK_BIAS) {
		return { yieldMove: true, state: { ...state, preserveNativeCrossAxisScroll: true } };
	}
	if (drawerAxis >= AXIS_LOCK_SLOP) {
		return { yieldMove: false, state: { ...state, drawerAxisAttributed: true } };
	}
	return { yieldMove: true, state };
}

/** A drawer touch as the move decision reads it: the arbitration's state and its last point. */
export interface DrawerTouchMoveTrack extends DrawerTouchAxisTrack {
	/** Where the touch was on its last move. */
	readonly last: Point;
}

/** What the platform knows about one touch move. */
export interface DrawerTouchMoveInput {
	readonly point: Point;
	/** How many fingers are down (two pinch-zoom). */
	readonly touchCount: number;
	/** Whether the browser can still cancel the move (it hasn't committed to a native scroll). */
	readonly cancelable: boolean;
	/**
	 * Whether the move stays native whatever it does: it adjusts a text selection, or a nested
	 * drawer is open.
	 */
	readonly passThrough: boolean;
	readonly axis: SwipeAxis;
	readonly direction: SwipeDirection;
	/**
	 * The touch's scroll container along the drawer's axis: how far it is scrolled and can be, or
	 * `null` when there is none (the page's own scroller doesn't count).
	 */
	readonly scroll: ScrollMetrics | null;
}

/** What a touch move does, and the touch's state after it. */
export interface DrawerTouchMove<S extends DrawerTouchMoveTrack> {
	readonly state: S;
	/** Whether the move stops here (no page scroll, nothing below sees it). */
	readonly claim: boolean;
	/** Whether the move's default (a native scroll) is prevented. */
	readonly preventDefault: boolean;
	/** Whether the move drives the swipe. */
	readonly feed: boolean;
}

/**
 * Decides one touch move on an open drawer (the Viewport's touch-move handler): pinch zoom, text
 * selection and a nested drawer's moves stay native; the cross-axis arbitration may yield; with
 * no scroll container the swipe takes the move; content that doesn't overflow keeps the page from
 * scrolling; scrolling content scrolls until it is at the edge the move leaves, and from there the
 * swipe takes the move (and keeps it for the rest of the touch).
 */
export function decideTouchMove<S extends DrawerTouchMoveTrack>(
	state: S,
	facts: DrawerTouchMoveInput,
): DrawerTouchMove<S> {
	const { point, cancelable, axis } = facts;
	const vertical = axis === "vertical";
	const delta = vertical ? point.y - state.last.y : point.x - state.last.x;
	const leave = (next: S): DrawerTouchMove<S> => ({
		state: { ...next, last: point },
		claim: false,
		preventDefault: false,
		feed: false,
	});
	if (facts.touchCount === 2 || facts.passThrough) {
		return leave(state);
	}
	const arbitration = arbitrateTouchAxis(state, point, cancelable, vertical);
	const arbitrated = arbitration.state;
	if (arbitration.yieldMove) {
		return leave(arbitrated);
	}
	const moved = { ...arbitrated, last: point };
	if (!facts.scroll) {
		return { state: moved, claim: true, preventDefault: cancelable, feed: true };
	}
	if (facts.scroll.max <= 0) {
		// Content that doesn't overflow on the drawer's axis: keep the page from scrolling instead.
		return { state: moved, claim: true, preventDefault: cancelable, feed: false };
	}
	let allowSwipe = arbitrated.allowSwipe;
	let preventDefault = false;
	if (delta !== 0) {
		if (!allowSwipe) {
			allowSwipe =
				cancelable && canSwipeFromScrollEdgeOnMove(facts.scroll, axis, facts.direction, delta);
			preventDefault = allowSwipe;
		} else {
			preventDefault = cancelable;
		}
	}
	const swipes = allowSwipe === true;
	return {
		state: { ...moved, allowSwipe },
		claim: swipes,
		preventDefault,
		feed: swipes,
	};
}
