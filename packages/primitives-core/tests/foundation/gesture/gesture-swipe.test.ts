// A swipe's per-move math: displacement along a direction, damping against it, the transform each
// move gives and the release.
import { describe, expect, it } from "vitest";

import {
	dampSwipeDelta,
	getDisplacement,
	moveSwipe,
	NO_VELOCITY,
	recordSwipeSample,
	releaseSwipe,
	startSwipe,
	type SwipeDirection,
	type SwipeTrack,
} from "../../../src/foundation/gesture/index.js";

const REST = { x: 0, y: 0, scale: 1 };

/** Presses at the origin and moves through `points` (each with its movement since the last). */
function drag(points: readonly [number, number][], directions: readonly SwipeDirection[]) {
	let track = startSwipe({ x: 0, y: 0 }, REST);
	let last: [number, number] = [0, 0];
	// The first move re-anchors the start (touch reports the press late): start from the origin.
	track = moveSwipe(track, { x: 0, y: 0, movementX: 0, movementY: 0 }, directions);
	for (const [x, y] of points) {
		track = moveSwipe(track, { x, y, movementX: x - last[0], movementY: y - last[1] }, directions);
		last = [x, y];
	}
	return track;
}

describe("getDisplacement", () => {
	it("measures movement towards each direction", () => {
		expect(getDisplacement("up", 3, -10)).toBe(10);
		expect(getDisplacement("down", 3, -10)).toBe(-10);
		expect(getDisplacement("left", -7, 0)).toBe(7);
		expect(getDisplacement("right", -7, 0)).toBe(-7);
	});
});

describe("dampSwipeDelta", () => {
	it("damps movement towards directions that can't dismiss", () => {
		expect(dampSwipeDelta(16, -9, ["right"])).toEqual({ x: 16, y: -3 });
		expect(dampSwipeDelta(-16, 9, ["right", "down"])).toEqual({ x: -4, y: 9 });
	});
});

describe("moveSwipe and releaseSwipe", () => {
	it("re-anchors the start on the first move", () => {
		let track = startSwipe({ x: 0, y: 0 }, REST);
		track = moveSwipe(track, { x: 5, y: 5, movementX: 5, movementY: 5 }, ["down"]);
		expect(track.start).toEqual({ x: 5, y: 5 });
		expect(track.offset).toEqual({ x: 0, y: 0 });
	});

	it("sets out in the direction it moves first and dismisses past the threshold", () => {
		const track = drag(
			[
				[0, 20],
				[0, 45],
			],
			["down", "right"],
		);
		expect(track.intended).toBe("down");
		expect(track.direction).toBe("down");
		expect(track.lockedAxis).toBe("vertical");
		expect(track.offset).toEqual({ x: 0, y: 45 });
		expect(releaseSwipe(track, ["down", "right"], false)).toBe("down");
	});

	it.each([
		{ directions: ["left", "right"], to: [60, 0], direction: "right" },
		{ directions: ["left", "down"], to: [15, 60], direction: "down" },
	] as const)(
		"sets out only once it moves from its start: $direction of $directions",
		({ directions, to: [x, y], direction }) => {
			const track = drag(
				[
					[x / 5, y / 5],
					[x, y],
				],
				directions,
			);
			expect([track.direction, releaseSwipe(track, directions, false)]).toEqual([
				direction,
				direction,
			]);
		},
	);

	it("snaps back below the threshold or when the pointer is canceled", () => {
		const short = drag([[0, 30]], ["down"]);
		expect(releaseSwipe(short, ["down"], false)).toBeUndefined();
		const long = drag([[0, 60]], ["down"]);
		expect(releaseSwipe(long, ["down"], true)).toBeUndefined();
	});

	it("locks to the axis it moved most on when both axes swipe", () => {
		const track = drag(
			[
				[30, 5],
				[60, 40],
			],
			["down", "right"],
		);
		expect(track.lockedAxis).toBe("horizontal");
		expect(track.offset.y).toBe(0);
		expect(releaseSwipe(track, ["down", "right"], false)).toBe("right");
	});

	it("cancels when the user moves back after setting out (one direction per axis)", () => {
		const track: SwipeTrack = drag(
			[
				[0, 30],
				[0, 15],
			],
			["down"],
		);
		expect(track.cancelled).toBe(true);
		expect(releaseSwipe(track, ["down"], false)).toBeUndefined();
	});

	it("doesn't cancel when both directions of an axis can swipe", () => {
		const track = drag(
			[
				[0, 30],
				[0, 15],
			],
			["up", "down"],
		);
		expect(track.cancelled).toBe(false);
	});

	it("ignores a direction that can't swipe and damps the movement towards it", () => {
		const track = drag([[0, -25]], ["down"]);
		expect(track.intended).toBeUndefined();
		expect(track.offset.y).toBe(-5);
		expect(releaseSwipe(track, ["down"], false)).toBeUndefined();
	});
});

describe("recordSwipeSample", () => {
	it("measures velocity between samples, skipping the first one that stands still", () => {
		let state = recordSwipeSample(NO_VELOCITY, { x: 0, y: 0, time: 0 });
		state = recordSwipeSample(state, { x: 0, y: 20, time: 10 });
		expect(state.velocity).toEqual({ x: 0, y: 2 });
		state = recordSwipeSample(state, { x: 0, y: 20.5, time: 20 });
		expect(state.velocity).toEqual({ x: 0, y: 2 });
		// A second one in a row counts, measured from the last kept sample.
		state = recordSwipeSample(state, { x: 0, y: 20.5, time: 30 });
		expect(state.velocity).toEqual({ x: 0, y: 0.025 });
	});

	it("measures over at least a few milliseconds", () => {
		let state = recordSwipeSample(NO_VELOCITY, { x: 0, y: 0, time: 0 });
		state = recordSwipeSample(state, { x: 8, y: 0, time: 1 });
		expect(state.velocity.x).toBe(2);
	});
});
