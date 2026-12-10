// PressAndHold on the fake platform: a press steps at once, repeats after a delay, stops at a
// boundary or on release, and decides which follow-up click to skip. The listeners are a stub that
// records the release listener and the context-menu block.
import { describe, expect, it, vi } from "vitest";

import {
	isScrollMove,
	isTouchLikePointerType,
	PressAndHold,
	type PressAndHoldListeners,
	type PressAndHoldDeps as PressAndHoldOptions,
} from "../../../src/foundation/press/index.js";
import { createFakePlatform } from "../../kit/kit-fake-platform.js";

type HoldEvent = string;

function setup(options: Partial<PressAndHoldOptions<HoldEvent>> & { boundaryAfter?: number } = {}) {
	const { scheduler } = createFakePlatform();
	const listeners = new Set<(event: HoldEvent) => void>();
	let blocked = 0;
	const host: PressAndHoldListeners<HoldEvent> = {
		listenForRelease(release) {
			listeners.add(release);
			return () => listeners.delete(release);
		},
		blockContextMenu() {
			blocked += 1;
			return () => {
				blocked -= 1;
			};
		},
	};
	let steps = 0;
	const tick = vi.fn((_event: HoldEvent | undefined) => {
		steps += 1;
		return options.boundaryAfter === undefined || steps < options.boundaryAfter;
	});
	const onStop = vi.fn();
	const gesture = new PressAndHold<HoldEvent>({
		scheduler,
		listeners: host,
		tick,
		onStop,
		...options,
	});
	return {
		scheduler,
		gesture,
		tick,
		onStop,
		get listeners() {
			return listeners.size;
		},
		get blocked() {
			return blocked;
		},
		/** The press ends anywhere: the release listeners run once, like a `{ once: true }` one. */
		release(event: HoldEvent) {
			for (const listener of listeners) {
				listeners.delete(listener);
				listener(event);
			}
		},
	};
}

const mouse = { pointerType: "mouse", x: 0, y: 0 } as const;
const touch = { pointerType: "touch", x: 0, y: 0 } as const;
const click = (detail: number, defaultPrevented = false) => ({ detail, defaultPrevented });

describe("isTouchLikePointerType", () => {
	it("treats touch and pen as touch-like, mouse and unknown as not", () => {
		expect(isTouchLikePointerType("touch")).toBe(true);
		expect(isTouchLikePointerType("pen")).toBe(true);
		expect(isTouchLikePointerType("mouse")).toBe(false);
		expect(isTouchLikePointerType("")).toBe(false);
	});
});

describe("isScrollMove", () => {
	it("is a scroll only when the move is farther than the distance", () => {
		// A 3-4-5 move: exactly the distance is not a scroll.
		expect(isScrollMove(0, 0, 3, 4, 5)).toBe(false);
		expect(isScrollMove(0, 0, 3, 4, 4.9)).toBe(true);
		expect(isScrollMove(10, 10, 10, 10, 0)).toBe(false);
		expect(isScrollMove(10, 10, 1, 10, 8)).toBe(true);
		expect(isScrollMove(10, 10, 10, 19, 8)).toBe(true);
	});
});

describe("PressAndHold", () => {
	describe("mouse", () => {
		it("steps at once with the press, then after 400ms every 60ms", () => {
			const t = setup();
			t.gesture.pointerDown(mouse, "down");
			expect(t.tick).toHaveBeenCalledTimes(1);
			expect(t.tick).toHaveBeenLastCalledWith("down");

			t.scheduler.advance(459);
			expect(t.tick).toHaveBeenCalledTimes(1);
			t.scheduler.advance(1);
			expect(t.tick).toHaveBeenCalledTimes(2);
			t.scheduler.advance(60);
			expect(t.tick).toHaveBeenCalledTimes(3);
			t.scheduler.advance(600);
			expect(t.tick).toHaveBeenCalledTimes(13);
			expect(t.tick).toHaveBeenLastCalledWith("down");
		});

		it("honours custom start and tick delays", () => {
			const t = setup({ startDelay: 100, tickDelay: 10 });
			t.gesture.pointerDown(mouse, "down");
			t.scheduler.advance(109);
			expect(t.tick).toHaveBeenCalledTimes(1);
			t.scheduler.advance(1);
			expect(t.tick).toHaveBeenCalledTimes(2);
			t.scheduler.advance(30);
			expect(t.tick).toHaveBeenCalledTimes(5);
		});

		it("blocks the context menu while the hold runs", () => {
			const t = setup();
			expect(t.blocked).toBe(0);
			t.gesture.pointerDown(mouse, "down");
			expect(t.blocked).toBe(1);
			t.release("up");
			expect(t.blocked).toBe(0);
		});

		it("stops when a step returns false", () => {
			const t = setup({ boundaryAfter: 3 });
			t.gesture.pointerDown(mouse, "down");
			t.scheduler.advance(10_000);
			expect(t.tick).toHaveBeenCalledTimes(3);
			expect(t.scheduler.pending.timeouts).toBe(0);
			expect(t.blocked).toBe(0);
		});

		it("schedules nothing when the first step returns false", () => {
			const t = setup({ boundaryAfter: 1 });
			t.gesture.pointerDown(mouse, "down");
			expect(t.tick).toHaveBeenCalledTimes(1);
			expect(t.scheduler.pending.timeouts).toBe(0);
			expect(t.blocked).toBe(0);
		});
	});

	describe("release", () => {
		it("stops the hold and fires onStop once with the release event", () => {
			const t = setup();
			t.gesture.pointerDown(mouse, "down");
			t.scheduler.advance(500);
			const steps = t.tick.mock.calls.length;
			t.release("up");
			expect(t.onStop).toHaveBeenCalledTimes(1);
			expect(t.onStop).toHaveBeenCalledWith("up");
			expect(t.listeners).toBe(0);
			t.scheduler.advance(1000);
			expect(t.tick).toHaveBeenCalledTimes(steps);
			t.release("up again");
			expect(t.onStop).toHaveBeenCalledTimes(1);
		});

		it("fires onStop once after a hold stopped at a boundary", () => {
			const t = setup({ boundaryAfter: 2 });
			t.gesture.pointerDown(mouse, "down");
			t.scheduler.advance(1000);
			expect(t.tick).toHaveBeenCalledTimes(2);
			expect(t.listeners).toBe(1);
			t.release("up");
			expect(t.onStop).toHaveBeenCalledTimes(1);
			expect(t.onStop).toHaveBeenCalledWith("up");
		});

		it("fires onStop once after the mouse left and re-entered", () => {
			const t = setup();
			t.gesture.pointerDown(mouse, "down");
			t.gesture.mouseLeave();
			t.scheduler.advance(1000);
			expect(t.tick).toHaveBeenCalledTimes(1);
			expect(t.blocked).toBe(0);

			t.gesture.mouseEnter("enter");
			expect(t.tick).toHaveBeenCalledTimes(2);
			expect(t.tick).toHaveBeenLastCalledWith("enter");
			t.gesture.mouseLeave();
			t.gesture.mouseEnter("enter");
			expect(t.listeners).toBe(1);
			expect(t.blocked).toBe(1);

			t.release("up");
			expect(t.onStop).toHaveBeenCalledTimes(1);
			expect(t.listeners).toBe(0);
		});

		it("does not resume on enter after the release", () => {
			const t = setup();
			t.gesture.pointerDown(mouse, "down");
			t.release("up");
			t.gesture.mouseEnter("enter");
			expect(t.tick).toHaveBeenCalledTimes(1);
		});

		it("stops on a mouse release over the button", () => {
			const t = setup();
			t.gesture.pointerDown(mouse, "down");
			t.gesture.mouseUp();
			t.scheduler.advance(1000);
			expect(t.tick).toHaveBeenCalledTimes(1);
			expect(t.blocked).toBe(0);
		});

		it("keeps the hold on leave and mouse up while a touch is on the button", () => {
			const t = setup();
			t.gesture.touchStart();
			t.gesture.pointerDown(mouse, "down");
			t.gesture.mouseLeave();
			t.gesture.mouseUp();
			t.scheduler.advance(460);
			expect(t.tick).toHaveBeenCalledTimes(2);
			t.gesture.touchEnd();
			t.gesture.mouseLeave();
			t.scheduler.advance(1000);
			expect(t.tick).toHaveBeenCalledTimes(2);
		});
	});

	describe("touch", () => {
		it("waits 50ms before starting", () => {
			const t = setup();
			t.gesture.pointerDown(touch, "down");
			expect(t.tick).not.toHaveBeenCalled();
			t.scheduler.advance(49);
			expect(t.tick).not.toHaveBeenCalled();
			t.scheduler.advance(1);
			expect(t.tick).toHaveBeenCalledTimes(1);
			expect(t.tick).toHaveBeenLastCalledWith("down");
			t.scheduler.advance(460);
			expect(t.tick).toHaveBeenCalledTimes(2);
		});

		it("treats a pen as touch", () => {
			const t = setup();
			t.gesture.pointerDown({ pointerType: "pen", x: 0, y: 0 }, "down");
			expect(t.tick).not.toHaveBeenCalled();
			t.scheduler.advance(50);
			expect(t.tick).toHaveBeenCalledTimes(1);
		});

		it("starts after fewer than three small moves", () => {
			const t = setup();
			t.gesture.pointerDown(touch, "down");
			t.gesture.pointerMove({ pointerType: "touch", x: 1, y: 1 });
			t.gesture.pointerMove({ pointerType: "touch", x: 2, y: 2 });
			t.scheduler.advance(50);
			expect(t.tick).toHaveBeenCalledTimes(1);
		});

		it("does not start after three or more moves", () => {
			const t = setup();
			t.gesture.pointerDown(touch, "down");
			for (let i = 1; i <= 3; i += 1) {
				t.gesture.pointerMove({ pointerType: "touch", x: i, y: 0 });
			}
			t.scheduler.advance(1000);
			expect(t.tick).not.toHaveBeenCalled();
			expect(t.blocked).toBe(0);
		});

		it("cancels on a move farther than the scroll distance", () => {
			const t = setup();
			t.gesture.pointerDown(touch, "down");
			t.gesture.pointerMove({ pointerType: "touch", x: 0, y: 9 });
			t.scheduler.advance(1000);
			expect(t.tick).not.toHaveBeenCalled();
			expect(t.scheduler.pending.timeouts).toBe(0);
		});

		it("keeps a move of exactly the scroll distance", () => {
			const t = setup();
			t.gesture.pointerDown(touch, "down");
			t.gesture.pointerMove({ pointerType: "touch", x: 0, y: 8 });
			t.scheduler.advance(50);
			expect(t.tick).toHaveBeenCalledTimes(1);
		});

		it("stops a running hold on a scroll-distance move", () => {
			const t = setup({ scrollDistance: 2 });
			t.gesture.pointerDown(touch, "down");
			t.scheduler.advance(50);
			expect(t.tick).toHaveBeenCalledTimes(1);
			t.gesture.pointerMove({ pointerType: "touch", x: 3, y: 0 });
			t.scheduler.advance(1000);
			expect(t.tick).toHaveBeenCalledTimes(1);
			expect(t.blocked).toBe(0);
		});

		it("ignores mouse moves", () => {
			const t = setup();
			t.gesture.pointerDown(mouse, "down");
			t.gesture.pointerMove({ pointerType: "mouse", x: 100, y: 100 });
			t.scheduler.advance(460);
			expect(t.tick).toHaveBeenCalledTimes(2);
		});

		it("does not start after a quick tap released before the check", () => {
			const t = setup();
			t.gesture.pointerDown(touch, "down");
			t.scheduler.advance(20);
			t.gesture.pointerUp("touch");
			t.scheduler.advance(1000);
			expect(t.tick).not.toHaveBeenCalled();
		});

		it("does not resume a touch hold on mouse enter", () => {
			const t = setup();
			t.gesture.pointerDown(touch, "down");
			t.scheduler.advance(50);
			t.gesture.mouseLeave();
			t.gesture.mouseEnter("enter");
			expect(t.tick).toHaveBeenCalledTimes(1);
		});
	});

	describe("shouldSkipClick", () => {
		it("skips the click after a mouse press", () => {
			const t = setup();
			t.gesture.pointerDown(mouse, "down");
			t.release("up");
			expect(t.gesture.shouldSkipClick(click(1))).toBe(true);
		});

		it("keeps a keyboard click (detail 0)", () => {
			const t = setup();
			expect(t.gesture.shouldSkipClick(click(0))).toBe(false);
			t.gesture.pointerDown(mouse, "down");
			t.release("up");
			expect(t.gesture.shouldSkipClick(click(0))).toBe(false);
		});

		it("skips a prevented click", () => {
			const t = setup();
			expect(t.gesture.shouldSkipClick(click(0, true))).toBe(true);
		});

		it("skips the click a touch hold synthesizes", () => {
			const t = setup();
			t.gesture.pointerDown(touch, "down");
			t.scheduler.advance(50);
			t.gesture.pointerUp("touch");
			t.release("up");
			expect(t.gesture.shouldSkipClick(click(1))).toBe(true);
		});

		it("keeps the click after a touch tap or scroll", () => {
			const tap = setup();
			tap.gesture.pointerDown(touch, "down");
			tap.gesture.pointerUp("touch");
			tap.scheduler.advance(50);
			expect(tap.gesture.shouldSkipClick(click(1))).toBe(false);

			const moved = setup();
			moved.gesture.pointerDown(touch, "down");
			for (let i = 1; i <= 3; i += 1) {
				moved.gesture.pointerMove({ pointerType: "touch", x: i, y: 0 });
			}
			moved.scheduler.advance(50);
			expect(moved.gesture.shouldSkipClick(click(1))).toBe(false);
		});

		it("resets the touch skip on the next press", () => {
			const t = setup();
			t.gesture.pointerDown(touch, "down");
			t.scheduler.advance(50);
			t.release("up");
			expect(t.gesture.shouldSkipClick(click(1))).toBe(true);
			t.gesture.pointerDown(touch, "down");
			t.gesture.pointerUp("touch");
			t.scheduler.advance(50);
			expect(t.gesture.shouldSkipClick(click(1))).toBe(false);
		});
	});

	describe("cancel", () => {
		it("stops the hold and forgets the press", () => {
			const t = setup();
			t.gesture.pointerDown(mouse, "down");
			t.gesture.cancel();
			t.scheduler.advance(1000);
			expect(t.tick).toHaveBeenCalledTimes(1);
			expect(t.blocked).toBe(0);
			expect(t.scheduler.pending.timeouts).toBe(0);
			t.gesture.mouseEnter("enter");
			expect(t.tick).toHaveBeenCalledTimes(1);
		});

		it("drops a pending touch check", () => {
			const t = setup();
			t.gesture.pointerDown(touch, "down");
			t.gesture.cancel();
			t.scheduler.advance(1000);
			expect(t.tick).not.toHaveBeenCalled();
		});

		it("forgets the pointer type, so the next click falls back to its detail", () => {
			const t = setup();
			t.gesture.pointerDown(touch, "down");
			t.scheduler.advance(50);
			t.gesture.cancel();
			expect(t.gesture.shouldSkipClick(click(0))).toBe(false);
			expect(t.gesture.shouldSkipClick(click(1))).toBe(true);
		});
	});

	describe("dispose", () => {
		it("stops the hold and the release listener", () => {
			const t = setup();
			t.gesture.pointerDown(mouse, "down");
			expect(t.listeners).toBe(1);
			t.gesture.dispose();
			expect(t.listeners).toBe(0);
			expect(t.blocked).toBe(0);
			expect(t.scheduler.pending.timeouts).toBe(0);
			t.scheduler.advance(1000);
			expect(t.tick).toHaveBeenCalledTimes(1);
			t.release("up");
			expect(t.onStop).not.toHaveBeenCalled();
		});

		it("is safe before any press", () => {
			const t = setup();
			expect(() => t.gesture.dispose()).not.toThrow();
			expect(t.blocked).toBe(0);
		});
	});
});
