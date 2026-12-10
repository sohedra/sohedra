// A swipe's progress and its velocities at the release, which Drawer's swipe uses: plain values
// in, plain values out.
import type { Point } from "../kernel/index.js";
import {
	getDisplacement,
	MIN_RELEASE_VELOCITY_DURATION_MS,
	MIN_VELOCITY_SAMPLE_DISTANCE,
	type SwipeDirection,
	type SwipeVelocity,
} from "./gesture-swipe.js";

/** The shortest gesture the average velocity is measured over. */
const MIN_VELOCITY_DURATION_MS = 50;
/** A last sample older than this (ms) at the release means the pointer stopped: no fling. */
const MAX_RELEASE_VELOCITY_AGE_MS = 80;

/** An event time the platform reported, or `null` when it is missing or not usable. */
export function validTimeStamp(time: number): number | null {
	return Number.isFinite(time) && time > 0 ? time : null;
}

/**
 * How far a drag has gone towards `direction`, as a fraction of the element's `size` at its
 * resting `scale` (0 when it moved the other way or has no size). Not clamped.
 */
export function swipeProgress(
	direction: SwipeDirection,
	movement: Point,
	size: number,
	scale: number,
): number {
	const resolvedScale = scale || 1;
	const displacement = getDisplacement(direction, movement.x, movement.y);
	if (size > 0 && resolvedScale > 0 && displacement > 0) {
		return displacement / (size * resolvedScale);
	}
	return 0;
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

/**
 * A release's velocities: the gesture's average, and the velocity at the end, measured from the
 * last sample when it is recent and the pointer moved since (else the velocity between the last
 * two samples), and zero when the pointer held still before letting go.
 */
export function getSwipeReleaseVelocity(facts: SwipeReleaseInput): SwipeReleaseVelocity {
	const { movement, offset, startTime, endTime, velocity } = facts;
	const duration =
		startTime !== null && endTime !== null && endTime > startTime ? endTime - startTime : 0;
	const averageDuration = duration > 0 ? Math.max(duration, MIN_VELOCITY_DURATION_MS) : 0;
	let releaseVelocityX = velocity.velocity.x;
	let releaseVelocityY = velocity.velocity.y;
	const last = velocity.sample;
	if (last && endTime !== null && endTime >= last.time) {
		const age = endTime - last.time;
		if (age <= MAX_RELEASE_VELOCITY_AGE_MS) {
			const sampleDuration = Math.max(age, MIN_RELEASE_VELOCITY_DURATION_MS);
			const deltaX = offset.x - last.x;
			const deltaY = offset.y - last.y;
			if (Math.abs(deltaX) >= MIN_VELOCITY_SAMPLE_DISTANCE) {
				releaseVelocityX = deltaX / sampleDuration;
			}
			if (Math.abs(deltaY) >= MIN_VELOCITY_SAMPLE_DISTANCE) {
				releaseVelocityY = deltaY / sampleDuration;
			}
		} else {
			releaseVelocityX = 0;
			releaseVelocityY = 0;
		}
	}
	return {
		velocityX: averageDuration > 0 ? movement.x / averageDuration : 0,
		velocityY: averageDuration > 0 ? movement.y / averageDuration : 0,
		releaseVelocityX,
		releaseVelocityY,
	};
}
