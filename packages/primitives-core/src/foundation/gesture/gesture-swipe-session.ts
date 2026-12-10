// One swipe's bookkeeping from its press to its release, as a plain record and pure functions.
// Every function returns a new record, so a platform that keeps the swipe on a thread with no
// reactive code (or none of this package's classes) can hold it in a variable.
import type { Point } from "../kernel/index.js";
import { clamp } from "../number/index.js";
import {
	getSwipeReleaseVelocity,
	swipeProgress,
	type SwipeReleaseVelocity,
	validTimeStamp,
} from "./gesture-swipe-release.js";
import {
	moveSwipe,
	NO_VELOCITY,
	recordSwipeSample,
	releaseSwipe,
	startSwipe,
	type SwipeDirection,
	swipeMovement,
	type SwipeTrack,
	type SwipeTransform,
	type SwipeVelocity,
} from "./gesture-swipe.js";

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

/** A session with no gesture, with `threshold` as its dismiss line. */
export function idleSwipeSession(threshold: number): SwipeSession {
	return {
		track: null,
		threshold,
		startTime: null,
		velocity: NO_VELOCITY,
		size: { width: 0, height: 0 },
		progress: 0,
		lastDetails: null,
	};
}

/**
 * Starts a gesture at `position` on an element resting at `transform`. `size` is the element's
 * size (the session keeps the one it had when omitted).
 */
export function beginSwipeSession(
	session: SwipeSession,
	position: Point,
	transform: SwipeTransform,
	timeStamp: number,
	threshold: number,
	size: SwipeSize = session.size,
): SwipeSession {
	const startTime = validTimeStamp(timeStamp);
	return {
		...session,
		startTime,
		threshold,
		size,
		track: startSwipe(position, transform),
		velocity:
			startTime !== null
				? recordSwipeSample(NO_VELOCITY, { x: transform.x, y: transform.y, time: startTime })
				: NO_VELOCITY,
	};
}

/** Starts the drag from `start` (a swipe that waited for a scroll edge keeps its travel). */
export function anchorSwipeSession(session: SwipeSession, start: Point): SwipeSession {
	if (!session.track) {
		return session;
	}
	return {
		...session,
		track: { ...session.track, start, cancelBaseline: start, firstMove: false },
	};
}

/** Feeds a move through the swipe math and records a velocity sample. */
export function advanceSwipeSession(
	session: SwipeSession,
	position: Point,
	movement: Point,
	directions: readonly SwipeDirection[],
	timeStamp: number,
	trackDrag: boolean,
): SwipeAdvance {
	const previous = session.track;
	if (!previous) {
		return {
			session,
			intendedChanged: false,
			directionChanged: false,
			offsetChanged: false,
		};
	}
	let startTime = session.startTime;
	let velocity = session.velocity;
	const time = validTimeStamp(timeStamp);
	if (previous.firstMove && trackDrag) {
		// The first move re-anchors the drag (iOS reports the first touchmove late).
		if (time !== null) {
			startTime = time;
		}
		velocity = NO_VELOCITY;
	}
	const track = moveSwipe(
		previous,
		{ x: position.x, y: position.y, movementX: movement.x, movementY: movement.y },
		directions,
		{ threshold: session.threshold, keepPressStart: !trackDrag },
	);
	if (time !== null) {
		velocity = recordSwipeSample(velocity, { ...track.offset, time });
	}
	return {
		session: { ...session, track, startTime, velocity },
		intendedChanged: track.intended !== previous.intended,
		directionChanged: track.direction !== previous.direction,
		offsetChanged: track.offset.x !== previous.offset.x || track.offset.y !== previous.offset.y,
	};
}

/** How far the drag went towards `direction`, as a fraction of the element's size. */
export function swipeSessionProgress(
	session: SwipeSession,
	direction: SwipeDirection | undefined,
): number {
	const track = session.track;
	if (!direction || !track) {
		return 0;
	}
	const horizontal = direction === "left" || direction === "right";
	return swipeProgress(
		direction,
		swipeMovement(track),
		horizontal ? session.size.width : session.size.height,
		track.initial.scale,
	);
}

/** The drag so far and the direction it set out in. */
export function swipeSessionDetails(session: SwipeSession): SwipeProgressDetails {
	const movement = session.track ? swipeMovement(session.track) : { x: 0, y: 0 };
	return { deltaX: movement.x, deltaY: movement.y, direction: session.track?.intended };
}

/** The release's velocities at `timeStamp` (zero with no gesture). */
export function swipeSessionReleaseVelocity(
	session: SwipeSession,
	timeStamp: number,
): SwipeReleaseVelocity {
	const track = session.track;
	if (!track) {
		return { velocityX: 0, velocityY: 0, releaseVelocityX: 0, releaseVelocityY: 0 };
	}
	return getSwipeReleaseVelocity({
		movement: swipeMovement(track),
		offset: track.offset,
		startTime: session.startTime,
		endTime: validTimeStamp(timeStamp),
		velocity: session.velocity,
	});
}

/**
 * The direction a release dismisses in: the platform's `decision` when it made one (`true`
 * dismisses towards the intended direction, else `primary`), else the first direction moved past
 * the threshold (none after a change of mind).
 */
export function swipeSessionDismissDirection(
	session: SwipeSession,
	decision: boolean | void,
	directions: readonly SwipeDirection[],
	primary: SwipeDirection | undefined,
): SwipeDirection | undefined {
	const track = session.track;
	if (!track) {
		return undefined;
	}
	if (typeof decision === "boolean") {
		return decision ? (track.intended ?? primary) : undefined;
	}
	return releaseSwipe(track, directions, false, session.threshold);
}

/** Puts the element back where it rested (a canceled or settled gesture). */
export function snapBackSwipeSession(session: SwipeSession, clearDirection: boolean): SwipeSession {
	const track = session.track;
	if (!track) {
		return session;
	}
	return {
		...session,
		track: {
			...track,
			offset: { x: track.initial.x, y: track.initial.y },
			direction: clearDirection ? undefined : track.direction,
		},
	};
}

/**
 * Records a progress report: the clamped value to report, or `null` when neither the value nor
 * the details repeat the last report's.
 */
export function takeSwipeProgress(
	session: SwipeSession,
	next: number,
	details: SwipeProgressDetails | undefined,
): SwipeProgressTaken {
	const value = Number.isFinite(next) ? clamp(next, 0, 1) : 0;
	const changed = value !== session.progress;
	const last = session.lastDetails;
	const detailsChanged =
		details !== undefined &&
		(!last ||
			last.deltaX !== details.deltaX ||
			last.deltaY !== details.deltaY ||
			last.direction !== details.direction);
	if (!changed && !detailsChanged) {
		return { session, report: null };
	}
	return {
		session: {
			...session,
			progress: value,
			lastDetails: details ?? (changed ? null : session.lastDetails),
		},
		report: value,
	};
}
