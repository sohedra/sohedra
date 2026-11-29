// Swipe-to-dismiss math, run on every pointer move: plain values in, plain values out. The
// platform keeps a gesture's `SwipeTrack` between moves; only the gesture's settled outcome (the
// direction, whether it dismisses) reaches a store.
import type { Point } from "../kernel/index.js";

/** A pointer position and when it was there, which a swipe's velocity is measured from. */
export interface GestureSample {
	readonly x: number;
	readonly y: number;
	/** The time of the sample, in the scheduler's milliseconds. */
	readonly time: number;
}

export type SwipeDirection = "up" | "down" | "left" | "right";
export type SwipeAxis = "horizontal" | "vertical";

/** How far (px) a swipe must move towards a direction to dismiss. */
const SWIPE_THRESHOLD = 40;
/** How far (px) a swipe may move back from its furthest point before it counts as abandoned. */
const REVERSE_CANCEL_THRESHOLD = 10;
/** Movement towards a direction that doesn't dismiss is damped by this power. */
const OPPOSITE_DIRECTION_DAMPING_FACTOR = 0.5;
/** How far (px) a pointer must move before a press counts as a swipe. */
const MIN_DRAG_THRESHOLD = 1;

/** An element's resting translation and scale, read when the gesture starts. */
export interface SwipeTransform {
	readonly x: number;
	readonly y: number;
	readonly scale: number;
}

/** One pointer move: where it is, and how it moved since the last event. */
export interface SwipeMove {
	readonly x: number;
	readonly y: number;
	readonly movementX: number;
	readonly movementY: number;
}

/** A gesture in progress, from the press to the release. */
export interface SwipeTrack {
	/** Where the drag is measured from (moved to the first move's position). */
	readonly start: Point;
	/** Whether the next move is the first (it resets `start`: touch reports the press late). */
	readonly firstMove: boolean;
	/** Where the pointer last turned around, to measure a change of mind from. */
	readonly cancelBaseline: Point;
	/** The element's transform when the gesture started. */
	readonly initial: SwipeTransform;
	/** Where the element is dragged to (absolute translation). */
	readonly offset: Point;
	/** Whether the pointer has moved far enough to count as a swipe. */
	readonly real: boolean;
	/** The axis the swipe locked to, when both axes can swipe. */
	readonly lockedAxis: SwipeAxis | null;
	/** The direction the swipe set out in. */
	readonly intended: SwipeDirection | undefined;
	/** The furthest the swipe went towards `intended`. */
	readonly maxDisplacement: number;
	/** Whether the user changed their mind: releasing snaps back. */
	readonly cancelled: boolean;
	/** The direction to show (`data-swipe-direction`). */
	readonly direction: SwipeDirection | undefined;
}

/** How far a movement goes towards `direction`. */
export function getDisplacement(direction: SwipeDirection, deltaX: number, deltaY: number): number {
	switch (direction) {
		case "up":
			return -deltaY;
		case "down":
			return deltaY;
		case "left":
			return -deltaX;
		case "right":
			return deltaX;
		default:
			return 0;
	}
}

function hasHorizontal(directions: readonly SwipeDirection[]): boolean {
	return directions.includes("left") || directions.includes("right");
}

function hasVertical(directions: readonly SwipeDirection[]): boolean {
	return directions.includes("up") || directions.includes("down");
}

/** The movement after damping the parts that go towards a direction that can't dismiss. */
export function dampSwipeDelta(
	deltaX: number,
	deltaY: number,
	directions: readonly SwipeDirection[],
): Point {
	const damp = (delta: number) =>
		delta > 0
			? delta ** OPPOSITE_DIRECTION_DAMPING_FACTOR
			: -(Math.abs(delta) ** OPPOSITE_DIRECTION_DAMPING_FACTOR);
	const dampX =
		(deltaX > 0 && !directions.includes("right")) || (deltaX < 0 && !directions.includes("left"));
	const dampY =
		(deltaY > 0 && !directions.includes("down")) || (deltaY < 0 && !directions.includes("up"));
	return { x: dampX ? damp(deltaX) : deltaX, y: dampY ? damp(deltaY) : deltaY };
}

/** A gesture pressed at `point` on an element resting at `initial`. */
export function startSwipe(point: Point, initial: SwipeTransform): SwipeTrack {
	return {
		start: point,
		firstMove: true,
		cancelBaseline: point,
		initial,
		offset: { x: initial.x, y: initial.y },
		real: false,
		lockedAxis: null,
		intended: undefined,
		maxDisplacement: 0,
		cancelled: false,
		direction: undefined,
	};
}

/** How a gesture's moves are read. */
export interface SwipeMoveOptions {
	/**
	 * The dismiss line (px): moving this far towards `intended` from where the pointer last turned
	 * around undoes a change of mind. @default SWIPE_THRESHOLD
	 */
	readonly threshold?: number | undefined;
	/**
	 * Keeps the press position as the start instead of moving it to the first move's position. A
	 * gesture whose element doesn't follow the pointer (Drawer.SwipeArea) keeps the whole travel,
	 * so a quick flick that lands in one move still counts.
	 */
	readonly keepPressStart?: boolean | undefined;
}

/**
 * A swipe's move: the axis locks once the gesture is real when both axes can swipe. The gesture
 * after one move: the axis it locks to (once it is a real swipe, when both axes can
 * swipe), the direction it sets out in, whether the user changed their mind (moving back
 * `REVERSE_CANCEL_THRESHOLD` from the furthest point, when the opposite direction can't swipe),
 * and the damped offset to show.
 */
export function moveSwipe(
	track: SwipeTrack,
	move: SwipeMove,
	directions: readonly SwipeDirection[],
	options: SwipeMoveOptions = {},
): SwipeTrack {
	const threshold = options.threshold ?? SWIPE_THRESHOLD;
	const start = track.firstMove && !options.keepPressStart ? { x: move.x, y: move.y } : track.start;
	let baseline = track.cancelBaseline;
	if ((move.movementY < 0 && move.y > baseline.y) || (move.movementY > 0 && move.y < baseline.y)) {
		baseline = { x: baseline.x, y: move.y };
	}
	if ((move.movementX < 0 && move.x > baseline.x) || (move.movementX > 0 && move.x < baseline.x)) {
		baseline = { x: move.x, y: baseline.y };
	}

	const deltaX = move.x - start.x;
	const deltaY = move.y - start.y;
	const horizontal = hasHorizontal(directions);
	const vertical = hasVertical(directions);

	let { real, lockedAxis, intended, maxDisplacement, cancelled, direction } = track;
	if (!real && Math.sqrt(deltaX * deltaX + deltaY * deltaY) >= MIN_DRAG_THRESHOLD) {
		real = true;
		// Locking only matters when both axes can swipe; one axis already constrains the gesture.
		if (horizontal && vertical) {
			lockedAxis = Math.abs(deltaX) > Math.abs(deltaY) ? "horizontal" : "vertical";
		}
	}

	if (!intended) {
		let candidate: SwipeDirection | undefined;
		if (lockedAxis === "vertical") {
			candidate = deltaY > 0 ? "down" : deltaY < 0 ? "up" : undefined;
		} else if (lockedAxis === "horizontal") {
			candidate = deltaX > 0 ? "right" : deltaX < 0 ? "left" : undefined;
		} else if (Math.abs(deltaX) >= Math.abs(deltaY)) {
			candidate = deltaX > 0 ? "right" : "left";
		} else {
			candidate = deltaY > 0 ? "down" : "up";
		}
		if (candidate && directions.includes(candidate)) {
			intended = candidate;
			maxDisplacement = getDisplacement(candidate, deltaX, deltaY);
			direction = candidate;
		}
	} else {
		const displacement = getDisplacement(intended, move.x - baseline.x, move.y - baseline.y);
		if (displacement > threshold) {
			cancelled = false;
			direction = intended;
		} else if (
			!(directions.includes("left") && directions.includes("right")) &&
			!(directions.includes("up") && directions.includes("down")) &&
			maxDisplacement - displacement >= REVERSE_CANCEL_THRESHOLD
		) {
			cancelled = true;
		}
	}

	const damped = dampSwipeDelta(deltaX, deltaY, directions);
	return {
		start,
		firstMove: false,
		cancelBaseline: baseline,
		initial: track.initial,
		offset: {
			x: track.initial.x + (lockedAxis !== "vertical" && horizontal ? damped.x : 0),
			y: track.initial.y + (lockedAxis !== "horizontal" && vertical ? damped.y : 0),
		},
		real,
		lockedAxis,
		intended,
		maxDisplacement,
		cancelled,
		direction,
	};
}

/** How far the element is dragged from where it rested. */
export function swipeMovement(track: Pick<SwipeTrack, "offset" | "initial">): Point {
	return { x: track.offset.x - track.initial.x, y: track.offset.y - track.initial.y };
}

/**
 * The direction a released gesture dismisses in: the first allowed direction it moved past the
 * threshold in. `undefined` snaps back (also for a canceled pointer or a changed mind).
 */
export function releaseSwipe(
	track: SwipeTrack,
	directions: readonly SwipeDirection[],
	canceled: boolean,
	threshold = SWIPE_THRESHOLD,
): SwipeDirection | undefined {
	if (canceled || track.cancelled) {
		return undefined;
	}
	const { x, y } = swipeMovement(track);
	for (const direction of directions) {
		if (getDisplacement(direction, x, y) > threshold) {
			return direction;
		}
	}
	return undefined;
}

// Release velocity: for Drawer's swipe, which flings past its threshold on a fast release.

/** The shortest interval a velocity is measured over, so two close events don't spike it. */
export const MIN_RELEASE_VELOCITY_DURATION_MS = 4;
/** Moves smaller than this (px) on both axes count as standing still. */
export const MIN_VELOCITY_SAMPLE_DISTANCE = 1;

/** The drag's last sample and the velocity (px/ms) between the last two. */
export interface SwipeVelocity {
	readonly sample: GestureSample | null;
	readonly velocity: Point;
	/** Whether the last sample stood still (the first one that does is skipped). */
	readonly stationary: boolean;
}

export const NO_VELOCITY: SwipeVelocity = {
	sample: null,
	velocity: { x: 0, y: 0 },
	stationary: false,
};

/**
 * The velocity after a new drag sample. A first sample that stands still is skipped (a pause
 * before release shouldn't zero a fling); a second one in a row counts.
 */
export function recordSwipeSample(state: SwipeVelocity, sample: GestureSample): SwipeVelocity {
	const last = state.sample;
	if (!last || sample.time <= last.time) {
		return { ...state, sample };
	}
	const stationary =
		Math.abs(sample.x - last.x) < MIN_VELOCITY_SAMPLE_DISTANCE &&
		Math.abs(sample.y - last.y) < MIN_VELOCITY_SAMPLE_DISTANCE;
	if (stationary && !state.stationary) {
		return { ...state, stationary };
	}
	const duration = Math.max(sample.time - last.time, MIN_RELEASE_VELOCITY_DURATION_MS);
	return {
		sample,
		stationary,
		velocity: { x: (sample.x - last.x) / duration, y: (sample.y - last.y) / duration },
	};
}
