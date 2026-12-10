// A drawer's gestures as a page sees them: pointer events with their own `timeStamp` for timed
// swipes, and touch input as plain events of the touch types carrying plain points (desktop
// WebKit's `Touch` constructor throws and its `TouchEvent` takes only real touches).
import { flushSync } from "svelte";

export interface TimedSwipeStep {
	readonly type: "down" | "move" | "up";
	readonly x: number;
	readonly y: number;
	readonly time: number;
}

const EVENT_TYPES = { down: "pointerdown", move: "pointermove", up: "pointerup" } as const;

/** Fires a pointer event whose `timeStamp` is `time`. */
export function firePointer(
	target: Element,
	type: "pointerdown" | "pointermove" | "pointerup" | "pointercancel",
	init: PointerEventInit & { timeStamp?: number },
): PointerEvent {
	const { timeStamp, ...rest } = init;
	const event = new PointerEvent(type, {
		bubbles: true,
		cancelable: true,
		composed: true,
		pointerId: 1,
		pointerType: "mouse",
		...rest,
	});
	if (timeStamp !== undefined) {
		Object.defineProperty(event, "timeStamp", { value: timeStamp });
	}
	target.dispatchEvent(event);
	flushSync();
	return event;
}

/** Fires each step of a mouse swipe on `element`. */
export async function simulateTimedSwipe(element: Element, steps: readonly TimedSwipeStep[]) {
	for (const step of steps) {
		firePointer(element, EVENT_TYPES[step.type], {
			clientX: step.x,
			clientY: step.y,
			timeStamp: step.time,
			button: 0,
			buttons: step.type === "up" ? 0 : 1,
		});
		await Promise.resolve();
	}
}

export function simulateTimedRightSwipe(
	element: Element,
	startX: number,
	endX: number,
	startTime: number,
	moveTime: number,
	endTime: number,
) {
	return simulateTimedSwipe(element, [
		{ type: "down", x: startX, y: 100, time: startTime },
		{ type: "move", x: startX + 1, y: 100, time: moveTime },
		{ type: "move", x: endX, y: 100, time: endTime - 1 },
		{ type: "up", x: endX, y: 100, time: endTime },
	]);
}

export function simulateTimedDownSwipe(
	element: Element,
	startY: number,
	endY: number,
	startTime: number,
	moveTime: number,
	endTime: number,
	settleTime?: number,
) {
	return simulateTimedSwipe(element, [
		{ type: "down", x: 100, y: startY, time: startTime },
		{ type: "move", x: 100, y: startY + 1, time: moveTime },
		...(settleTime !== undefined && Number.isFinite(settleTime)
			? [{ type: "move" as const, x: 100, y: endY - 1, time: settleTime }]
			: []),
		{ type: "move", x: 100, y: endY, time: endTime - 1 },
		{ type: "up", x: 100, y: endY, time: endTime },
	]);
}

/**
 * Points `document.elementFromPoint` at `element` (the swipe hit-tests the press) and stubs
 * `ResizeObserver` (a measurement mid-gesture would re-render); returns the restore.
 */
export function setupSwipeTestEnv() {
	const originalElementFromPoint = document.elementFromPoint;
	const originalResizeObserver = globalThis.ResizeObserver;
	globalThis.ResizeObserver = class {
		observe() {}
		unobserve() {}
		disconnect() {}
	} as unknown as typeof ResizeObserver;
	return {
		pointAt(element: Element) {
			document.elementFromPoint = () => element;
		},
		cleanup() {
			document.elementFromPoint = originalElementFromPoint;
			globalThis.ResizeObserver = originalResizeObserver;
		},
	};
}

export interface TouchPoint {
	readonly identifier: number;
	readonly target: EventTarget;
	readonly clientX: number;
	readonly clientY: number;
}

/** A plain touch point on `target`. */
export function createTouch(
	target: EventTarget,
	point: { clientX: number; clientY: number },
	identifier = 1,
): TouchPoint {
	return { identifier, target, ...point };
}

/**
 * Fires a touch event on `target`: `touches` (and `changedTouches`, the same points unless given)
 * as plain points. Returns whether the event wasn't canceled, as `fireEvent` does.
 */
export function fireTouch(
	type: "touchstart" | "touchmove" | "touchend" | "touchcancel",
	target: EventTarget,
	init: {
		touches?: TouchPoint[];
		changedTouches?: TouchPoint[];
		cancelable?: boolean;
		timeStamp?: number;
	} = {},
): boolean {
	const event = createTouchEvent(type, init);
	const result = target.dispatchEvent(event);
	flushSync();
	return result;
}

/** A touch event to dispatch yourself. */
export function createTouchEvent(
	type: "touchstart" | "touchmove" | "touchend" | "touchcancel",
	init: {
		touches?: TouchPoint[];
		changedTouches?: TouchPoint[];
		cancelable?: boolean;
		timeStamp?: number;
	} = {},
): Event {
	const event = new Event(type, {
		bubbles: true,
		cancelable: init.cancelable ?? true,
		composed: true,
	});
	const touches = init.touches ?? [];
	Object.defineProperty(event, "touches", { value: touches, configurable: true });
	Object.defineProperty(event, "changedTouches", {
		value: init.changedTouches ?? touches,
		configurable: true,
	});
	if (init.timeStamp !== undefined) {
		Object.defineProperty(event, "timeStamp", { value: init.timeStamp });
	}
	return event;
}

/**
 * A mouse swipe from `(startX, startY)` to `(endX, endY)`: a press, a first move one pixel along
 * the way, the move to the end, then a release (or cancel) on `releaseTarget`.
 */
export function simulateSwipe(
	element: Element,
	startX: number,
	startY: number,
	endX: number,
	endY: number,
	releaseTarget: Element | Document = element,
	releaseType: "pointerup" | "pointercancel" = "pointerup",
) {
	firePointer(element, "pointerdown", { clientX: startX, clientY: startY, button: 0 });
	firePointer(element, "pointermove", {
		clientX: startX + Math.sign(endX - startX),
		clientY: startY + Math.sign(endY - startY),
	});
	firePointer(element, "pointermove", { clientX: endX, clientY: endY });
	firePointer(releaseTarget as Element, releaseType, { clientX: endX, clientY: endY });
}

/** Gives `element` no-op `setPointerCapture` (and, by default, `releasePointerCapture`). */
export function stubPointerCapture(element: Element, release = true) {
	Object.defineProperty(element, "setPointerCapture", { configurable: true, value: () => {} });
	if (release) {
		Object.defineProperty(element, "releasePointerCapture", {
			configurable: true,
			value: () => {},
		});
	}
}
