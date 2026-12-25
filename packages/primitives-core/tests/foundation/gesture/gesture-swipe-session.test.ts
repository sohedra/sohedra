// A swipe's bookkeeping as plain records and pure functions: begin, anchor, advance, progress,
// release and snap back.
import { describe, expect, it } from "vitest";

import {
	advanceSwipeSession,
	anchorSwipeSession,
	beginSwipeSession,
	idleSwipeSession,
	snapBackSwipeSession,
	swipeSessionDetails,
	swipeSessionDismissDirection,
	swipeSessionProgress,
	swipeSessionReleaseVelocity,
	takeSwipeProgress,
} from "../../../src/foundation/gesture/index.js";

const REST = { x: 0, y: 0, scale: 1 };
const DOWN = ["down"] as const;

function begun(threshold = 40) {
	return beginSwipeSession(idleSwipeSession(40), { x: 10, y: 10 }, REST, 1000, threshold, {
		width: 200,
		height: 400,
	});
}

// The first move only re-anchors the drag at where the pointer is: settle it at the press first.
function dragged(to: number, time: number, session = begun()) {
	const settled = session.track?.firstMove
		? advanceSwipeSession(session, { x: 10, y: 10 }, { x: 0, y: 0 }, DOWN, 1004, true).session
		: session;
	return advanceSwipeSession(settled, { x: 10, y: 10 + to }, { x: 0, y: to }, DOWN, time, true);
}

describe("idle and begin", () => {
	it("starts with no track and zeroed state", () => {
		const idle = idleSwipeSession(25);
		expect(idle.track).toBeNull();
		expect(idle.threshold).toBe(25);
		expect(idle.size).toEqual({ width: 0, height: 0 });
		expect(idle.progress).toBe(0);
		expect(idle.lastDetails).toBeNull();
	});

	it("begins a track, records the first sample and returns a new record", () => {
		const idle = idleSwipeSession(40);
		const session = beginSwipeSession(idle, { x: 1, y: 2 }, { x: 5, y: 6, scale: 1 }, 100, 30);
		expect(idle.track).toBeNull();
		expect(session.track?.start).toEqual({ x: 1, y: 2 });
		expect(session.threshold).toBe(30);
		expect(session.startTime).toBe(100);
		expect(session.velocity.sample).toEqual({ x: 5, y: 6, time: 100 });
		expect(session.size).toEqual({ width: 0, height: 0 });
	});

	it("takes no sample and no start time from an unusable time stamp", () => {
		const session = beginSwipeSession(idleSwipeSession(40), { x: 0, y: 0 }, REST, 0, 40);
		expect(session.startTime).toBeNull();
		expect(session.velocity.sample).toBeNull();
	});
});

describe("advanceSwipeSession", () => {
	it("flags what the move changed", () => {
		const first = dragged(20, 1016);
		expect(first.intendedChanged).toBe(true);
		expect(first.directionChanged).toBe(true);
		expect(first.offsetChanged).toBe(true);
		const second = dragged(30, 1032, first.session);
		expect(second.intendedChanged).toBe(false);
		expect(second.directionChanged).toBe(false);
		expect(second.offsetChanged).toBe(true);
		const still = dragged(30, 1048, second.session);
		expect(still.offsetChanged).toBe(false);
	});

	it("re-anchors the start time and drops the velocity on the first move of a followed drag", () => {
		const next = advanceSwipeSession(
			begun(),
			{ x: 10, y: 30 },
			{ x: 0, y: 20 },
			DOWN,
			1100,
			true,
		).session;
		expect(next.startTime).toBe(1100);
		expect(next.velocity.sample?.time).toBe(1100);
		expect(next.track?.start).toEqual({ x: 10, y: 30 });
		const kept = advanceSwipeSession(
			begun(),
			{ x: 10, y: 30 },
			{ x: 0, y: 20 },
			DOWN,
			1100,
			false,
		).session;
		expect(kept.startTime).toBe(1000);
	});

	it("changes nothing without a track", () => {
		const idle = idleSwipeSession(40);
		const result = advanceSwipeSession(idle, { x: 0, y: 0 }, { x: 0, y: 0 }, DOWN, 10, true);
		expect(result.session).toBe(idle);
		expect(result.offsetChanged).toBe(false);
	});
});

describe("anchorSwipeSession", () => {
	it("restarts the drag from a point", () => {
		const session = anchorSwipeSession(begun(), { x: 3, y: 4 });
		expect(session.track).toMatchObject({ start: { x: 3, y: 4 }, firstMove: false });
		expect(session.track?.cancelBaseline).toEqual({ x: 3, y: 4 });
		expect(session.startTime).toBe(1000);
	});

	it("times the drag from the press when given its time", () => {
		const pressed = anchorSwipeSession(begun(), { x: 10, y: 10 }, 984);
		expect(pressed.startTime).toBe(984);
		const moved = advanceSwipeSession(
			pressed,
			{ x: 10, y: 30 },
			{ x: 0, y: 20 },
			DOWN,
			1000,
			false,
		).session;
		expect(swipeSessionReleaseVelocity(moved, 1016).releaseVelocityY).toBeCloseTo(20 / 16);
	});

	it("keeps its own time when the press has no usable one", () => {
		expect(anchorSwipeSession(begun(), { x: 10, y: 10 }, 0).startTime).toBe(1000);
	});

	it("leaves an idle session alone", () => {
		const idle = idleSwipeSession(40);
		expect(anchorSwipeSession(idle, { x: 1, y: 1 })).toBe(idle);
	});
});

describe("progress and details", () => {
	it("gives the fraction of the size dragged towards a direction", () => {
		const session = dragged(100, 1016).session;
		expect(swipeSessionProgress(session, "down")).toBe(0.25);
		expect(swipeSessionProgress(session, "up")).toBe(0);
		expect(swipeSessionProgress(session, undefined)).toBe(0);
		expect(swipeSessionProgress(idleSwipeSession(40), "down")).toBe(0);
	});

	it("gives the drag and the direction it set out in", () => {
		expect(swipeSessionDetails(idleSwipeSession(40))).toEqual({
			deltaX: 0,
			deltaY: 0,
			direction: undefined,
		});
		expect(swipeSessionDetails(dragged(20, 1016).session)).toEqual({
			deltaX: 0,
			deltaY: 20,
			direction: "down",
		});
	});
});

describe("swipeSessionReleaseVelocity", () => {
	it("measures the average and the release velocity", () => {
		let session = dragged(50, 1016).session;
		session = dragged(100, 1032, session).session;
		const velocity = swipeSessionReleaseVelocity(session, 1040);
		expect(velocity.velocityX).toBe(0);
		expect(velocity.velocityY).toBeCloseTo(100 / 50);
		expect(velocity.releaseVelocityY).toBeGreaterThan(0);
	});

	it("is zero without a track", () => {
		expect(swipeSessionReleaseVelocity(idleSwipeSession(40), 100)).toEqual({
			velocityX: 0,
			velocityY: 0,
			releaseVelocityX: 0,
			releaseVelocityY: 0,
		});
	});

	it("drops a fling the pointer held still before", () => {
		const session = dragged(100, 1032).session;
		expect(swipeSessionReleaseVelocity(session, 1500).releaseVelocityY).toBe(0);
	});
});

describe("swipeSessionDismissDirection", () => {
	it("dismisses past the threshold and not before it", () => {
		expect(swipeSessionDismissDirection(dragged(50, 1016).session, undefined, DOWN, "down")).toBe(
			"down",
		);
		expect(
			swipeSessionDismissDirection(dragged(20, 1016).session, undefined, DOWN, "down"),
		).toBeUndefined();
	});

	it("uses the session's threshold", () => {
		const session = dragged(20, 1016, begun(10)).session;
		expect(swipeSessionDismissDirection(session, undefined, DOWN, "down")).toBe("down");
	});

	it("follows an explicit decision", () => {
		const session = dragged(20, 1016).session;
		expect(swipeSessionDismissDirection(session, true, DOWN, "up")).toBe("down");
		expect(swipeSessionDismissDirection(begun(), true, DOWN, "up")).toBe("up");
		expect(swipeSessionDismissDirection(dragged(80, 1016).session, false, DOWN, "down")).toBe(
			undefined,
		);
	});

	it("gives nothing without a track", () => {
		expect(swipeSessionDismissDirection(idleSwipeSession(40), true, DOWN, "down")).toBeUndefined();
	});
});

describe("snapBackSwipeSession", () => {
	it("returns the offset to where the element rested", () => {
		const session = dragged(60, 1016).session;
		const kept = snapBackSwipeSession(session, false);
		expect(kept.track?.offset).toEqual({ x: 0, y: 0 });
		expect(kept.track?.direction).toBe("down");
		expect(snapBackSwipeSession(session, true).track?.direction).toBeUndefined();
		expect(session.track?.offset.y).toBe(60);
	});

	it("leaves an idle session alone", () => {
		const idle = idleSwipeSession(40);
		expect(snapBackSwipeSession(idle, true)).toBe(idle);
	});
});

describe("takeSwipeProgress", () => {
	const details = { deltaX: 0, deltaY: 10, direction: "down" as const };

	it("reports a changed value, clamped", () => {
		const taken = takeSwipeProgress(idleSwipeSession(40), 0.5, undefined);
		expect(taken.report).toBe(0.5);
		expect(taken.session.progress).toBe(0.5);
		expect(takeSwipeProgress(idleSwipeSession(40), 3, undefined).report).toBe(1);
		expect(takeSwipeProgress(idleSwipeSession(40), -1, undefined).report).toBeNull();
		expect(takeSwipeProgress(taken.session, Number.NaN, undefined).report).toBe(0);
	});

	it("drops a repeat of the value and the details", () => {
		const first = takeSwipeProgress(idleSwipeSession(40), 0.5, details);
		const again = takeSwipeProgress(first.session, 0.5, { ...details });
		expect(again.report).toBeNull();
		expect(again.session).toBe(first.session);
		expect(takeSwipeProgress(first.session, 0.5, undefined).report).toBeNull();
	});

	it("reports changed details on the same value", () => {
		const first = takeSwipeProgress(idleSwipeSession(40), 0.5, details);
		const next = takeSwipeProgress(first.session, 0.5, { ...details, deltaY: 11 });
		expect(next.report).toBe(0.5);
		expect(next.session.lastDetails?.deltaY).toBe(11);
	});

	it("forgets the details when the value changes without any, and keeps them otherwise", () => {
		const first = takeSwipeProgress(idleSwipeSession(40), 0.5, details);
		expect(takeSwipeProgress(first.session, 0.6, undefined).session.lastDetails).toBeNull();
		const kept = takeSwipeProgress(first.session, 0.5, undefined);
		expect(kept.session.lastDetails).toBe(details);
	});
});
