// The options of a swipe's moves, and the velocity and progress of its release.
import { describe, expect, it } from "vitest";

import {
	getSwipeReleaseVelocity,
	moveSwipe,
	NO_VELOCITY,
	recordSwipeSample,
	startSwipe,
	swipeProgress,
	validTimeStamp,
} from "../../../src/foundation/gesture/index.js";

const REST = { x: 0, y: 0, scale: 1 };
const move = (x: number, y: number, movementX = 0, movementY = 0) => ({
	x,
	y,
	movementX,
	movementY,
});

describe("moveSwipe options", () => {
	it("keeps the press start when asked, so a single-move flick keeps its travel", () => {
		const track = moveSwipe(startSwipe({ x: 0, y: 0 }, REST), move(0, 30, 0, 30), ["down"], {
			keepPressStart: true,
		});
		expect(track.start).toEqual({ x: 0, y: 0 });
		expect(track.offset).toEqual({ x: 0, y: 30 });
	});

	it("clears a change of mind past its own threshold", () => {
		let track = startSwipe({ x: 0, y: 0 }, REST);
		track = moveSwipe(track, move(0, 0), ["down"], { threshold: 100 });
		track = moveSwipe(track, move(0, 50, 0, 50), ["down"], { threshold: 100 });
		track = moveSwipe(track, move(0, 30, 0, -20), ["down"], { threshold: 100 });
		expect(track.cancelled).toBe(true);
		// 60px back down from where it turned: below the 100px line, still canceled.
		track = moveSwipe(track, move(0, 90, 0, 60), ["down"], { threshold: 100 });
		expect(track.cancelled).toBe(true);
		track = moveSwipe(track, move(0, 140, 0, 50), ["down"], { threshold: 100 });
		expect(track.cancelled).toBe(false);
	});
});

describe("getSwipeReleaseVelocity", () => {
	it("averages over the gesture and measures the release from the last sample", () => {
		let velocity = recordSwipeSample(NO_VELOCITY, { x: 0, y: 0, time: 1000 });
		velocity = recordSwipeSample(velocity, { x: 0, y: 40, time: 1080 });
		const result = getSwipeReleaseVelocity({
			movement: { x: 0, y: 60 },
			offset: { x: 0, y: 60 },
			startTime: 1000,
			endTime: 1100,
			velocity,
		});
		expect(result.velocityY).toBeCloseTo(0.6);
		// 20px since the sample 20ms ago.
		expect(result.releaseVelocityY).toBeCloseTo(1);
		expect(result.releaseVelocityX).toBe(0);
	});

	it("averages over at least 50ms and drops the release velocity after a hold", () => {
		let velocity = recordSwipeSample(NO_VELOCITY, { x: 0, y: 0, time: 1000 });
		velocity = recordSwipeSample(velocity, { x: 0, y: 40, time: 1010 });
		const result = getSwipeReleaseVelocity({
			movement: { x: 0, y: 40 },
			offset: { x: 0, y: 40 },
			startTime: 1000,
			endTime: 1200,
			velocity,
		});
		expect(result.velocityY).toBeCloseTo(0.2);
		expect(result.releaseVelocityY).toBe(0);
		expect(
			getSwipeReleaseVelocity({
				movement: { x: 0, y: 40 },
				offset: { x: 0, y: 40 },
				startTime: 1000,
				endTime: 1020,
				velocity,
			}).velocityY,
		).toBeCloseTo(0.8);
	});

	it("has no velocity without usable times", () => {
		expect(validTimeStamp(0)).toBe(null);
		expect(validTimeStamp(Number.NaN)).toBe(null);
		expect(
			getSwipeReleaseVelocity({
				movement: { x: 0, y: 40 },
				offset: { x: 0, y: 40 },
				startTime: null,
				endTime: null,
				velocity: NO_VELOCITY,
			}),
		).toEqual({ velocityX: 0, velocityY: 0, releaseVelocityX: 0, releaseVelocityY: 0 });
	});
});

describe("swipeProgress", () => {
	it("is the displacement towards the direction over the scaled size", () => {
		expect(swipeProgress("down", { x: 0, y: 50 }, 200, 1)).toBe(0.25);
		expect(swipeProgress("down", { x: 0, y: 50 }, 100, 0.5)).toBe(1);
		expect(swipeProgress("down", { x: 0, y: -50 }, 200, 1)).toBe(0);
		expect(swipeProgress("left", { x: -20, y: 0 }, 0, 1)).toBe(0);
	});
});
