import {
	moveSwipe,
	releaseSwipe,
	startSwipe,
	swipeMovement,
	type SwipeTrack,
} from "@sohedra/primitives-core/foundation/gesture";
import type { ToastRootStore } from "@sohedra/primitives-core/toast";
import type { LynxMouseEvent, LynxTouchEvent } from "@sohedra/svelte-lynx";
import { untrack } from "svelte";

import { isOnPressable } from "../../foundation/button/index.js";
import type { LynxTypes, Props } from "../../foundation/kernel/index.js";
import { isPressTaken, useMousePress } from "../../foundation/press/index.js";
import { ToastRootCssVariables } from "./toast-attributes.js";
import type { ToastSwipe } from "./toast-types.js";

/** Lynx doesn't say where a `transform` put the toast: the CSS variables count from its place. */
const AT_REST = { x: 0, y: 0, scale: 1 };

/** Where the finger that moved, or the mouse, is. */
function pointOf(event: LynxTouchEvent | LynxMouseEvent) {
	const place = "touches" in event ? event.changedTouches[0] : event;
	return place ? { x: place.pageX, y: place.pageY } : null;
}

/**
 * Swiping a toast away: it follows the finger, or a desktop's mouse, by its CSS variables, and the release
 * closes it or lets it go back. On a button, a text field or a slider in it, that one has the press to itself.
 */
export function useToastSwipe(root: ToastRootStore<LynxTypes>): ToastSwipe {
	const { swipe } = root;
	let track: SwipeTrack | null = null;
	let last = { x: 0, y: 0 };
	let movement = $state.raw({ x: 0, y: 0 });

	function start(event: LynxTouchEvent | LynxMouseEvent) {
		// Lynx tells no end of a touch whose element went away: the next one ends it.
		end(true);
		const point = pointOf(event);
		if (!point || root.swipeDirections.length === 0) return;
		if (isPressTaken(event) || isOnPressable(event.currentTarget, event.target)) return;
		track = startSwipe(point, AT_REST);
		last = point;
	}

	function move(event: LynxTouchEvent | LynxMouseEvent) {
		const point = pointOf(event);
		if (!track || !point) return;
		const { direction, real } = track;
		const moved = { ...point, movementX: point.x - last.x, movementY: point.y - last.y };
		last = point;
		track = moveSwipe(track, moved, root.swipeDirections);
		if (track.real && !real) {
			swipe.start();
		}
		if (track.direction !== direction) {
			swipe.directionChanged(track.direction);
		}
		movement = swipeMovement(track);
	}

	function end(isCanceled: boolean) {
		if (!track) return;
		const dismissed = releaseSwipe(track, root.swipeDirections, isCanceled);
		track = null;
		// One that goes leaves from where the finger let go of it.
		if (!dismissed) {
			movement = { x: 0, y: 0 };
		}
		swipe.end(dismissed);
		if (dismissed) {
			root.close();
		}
	}

	const mouse = useMousePress({ start, move, end: () => end(false) });

	return {
		props: {
			ontouchstart: start,
			ontouchmove: move,
			ontouchend: () => end(false),
			ontouchcancel: () => end(true),
			...mouse,
		} satisfies Props,
		get style() {
			const { x, y } = movement;
			const variables = `${ToastRootCssVariables.swipeMovementX}: ${x}px; ${ToastRootCssVariables.swipeMovementY}: ${y}px`;
			// A transition would leave the toast behind the finger.
			return swipe.swiping ? `${variables}; transition: none` : variables;
		},
		reset() {
			track = null;
			untrack(() => (movement = { x: 0, y: 0 }));
		},
	};
}
