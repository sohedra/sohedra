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

/** The drag's last sample and the velocity (px/ms) between the last two. */
export interface SwipeVelocity {
	readonly sample: GestureSample | null;
	readonly velocity: Point;
	/** Whether the last sample stood still (the first one that does is skipped). */
	readonly stationary: boolean;
}

/** What the platform knows at a swipe's release. */
export interface SwipeReleaseInput {
	/** How far the element was dragged from where it rested. */
	readonly movement: Point;
	/** Where the element is dragged to (absolute translation), compared with the last sample. */
	readonly offset: Point;
	/** When the gesture started, and when it was released (`null` when unknown). */
	readonly startTime: number | null;
	readonly endTime: number | null;
	/** The drag's samples. */
	readonly velocity: SwipeVelocity;
}

/** A released swipe's velocities (px/ms). */
export interface SwipeReleaseVelocity {
	/** The average over the whole gesture (at least `MIN_VELOCITY_DURATION_MS`). */
	readonly velocityX: number;
	readonly velocityY: number;
	/** The velocity at the release: from the last sample, or 0 once it is too old. */
	readonly releaseVelocityX: number;
	readonly releaseVelocityY: number;
}

/** A scroll container's position on one axis: how far it is scrolled, and how far it can be. */
export interface ScrollMetrics {
	readonly offset: number;
	readonly max: number;
}

/** A swipe's progress details: the drag and the direction it set out in. */
export interface SwipeProgressDetails {
	readonly deltaX: number;
	readonly deltaY: number;
	readonly direction: SwipeDirection | undefined;
}

/** The size of the swiped element (px). */
export interface SwipeSize {
	readonly width: number;
	readonly height: number;
}

/** One swipe's bookkeeping. `track` is `null` while no gesture is going. */
export interface SwipeSession {
	readonly track: SwipeTrack | null;
	/** The dismiss line (px). */
	readonly threshold: number;
	/** When the gesture started (`null` when the platform gave no usable time). */
	readonly startTime: number | null;
	readonly velocity: SwipeVelocity;
	readonly size: SwipeSize;
	/** The last progress reported (0 to 1). */
	readonly progress: number;
	readonly lastDetails: SwipeProgressDetails | null;
}

/** What one move changed, for the wiring to report. */
export interface SwipeAdvance {
	readonly session: SwipeSession;
	readonly intendedChanged: boolean;
	readonly directionChanged: boolean;
	readonly offsetChanged: boolean;
}

/** A progress report to pass on, and the session that remembers it. */
export interface SwipeProgressTaken {
	readonly session: SwipeSession;
	/** The clamped progress to report, or `null` when neither it nor the details changed. */
	readonly report: number | null;
}
