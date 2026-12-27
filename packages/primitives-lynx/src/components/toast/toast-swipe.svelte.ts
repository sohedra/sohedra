import {
	moveSwipe,
	releaseSwipe,
	startSwipe,
	swipeMovement,
	type SwipeTrack,
} from "@sohedra/primitives-core/foundation/gesture";
import type { ToastRootStore } from "@sohedra/primitives-core/toast";
import type { LynxElement, LynxTouchEvent } from "@sohedra/svelte-lynx";
import { untrack } from "svelte";

import type { LynxTypes, Props } from "../../foundation/kernel/index.js";
import { ToastRootCssVariables } from "./toast-attributes.js";
import type { ToastSwipe } from "./toast-types.js";

/** Lynx doesn't say where a `transform` put the toast: the CSS variables count from its place. */
const AT_REST = { x: 0, y: 0, scale: 1 };

/** Where the finger that moved is. */
function pointOf({ changedTouches: [touch] }: LynxTouchEvent) {
	return touch ? { x: touch.pageX, y: touch.pageY } : null;
}

/**
 * Swiping a toast away: it follows the finger by its CSS variables, and the release closes it or lets it
 * go back. A finger on a button in it swipes nothing.
 */
export function useToastSwipe(root: ToastRootStore<LynxTypes>): ToastSwipe {
	const { swipe } = root;
	const buttons = new Set<LynxElement>();
	let track: SwipeTrack | null = null;
	let last = { x: 0, y: 0 };
	let movement = $state.raw({ x: 0, y: 0 });

	function ontouchstart(event: LynxTouchEvent) {
		// Lynx tells no end of a touch whose element went away: the next one ends it.
		end(true);
		const point = pointOf(event);
		if (!point || root.swipeDirections.length === 0) return;
		root.pressed("touch");
		if ([...buttons].some((button) => button.contains(event.target))) return;
		track = startSwipe(point, AT_REST);
		last = point;
	}

	function ontouchmove(event: LynxTouchEvent) {
		const point = pointOf(event);
		if (!track || !point) return;
		const { direction, real } = track;
		const moved = { ...point, movementX: point.x - last.x, movementY: point.y - last.y };
		last = point;
		track = moveSwipe(track, moved, root.swipeDirections);
		if (track.real && !real) swipe.start();
		if (track.direction !== direction) swipe.directionChanged(track.direction);
		movement = swipeMovement(track);
	}

	function end(isCanceled: boolean) {
		if (!track) return;
		const dismissed = releaseSwipe(track, root.swipeDirections, isCanceled);
		track = null;
		// One that goes leaves from where the finger let go of it.
		if (!dismissed) movement = { x: 0, y: 0 };
		swipe.end(dismissed);
		if (dismissed) root.close();
	}

	return {
		props: {
			ontouchstart,
			ontouchmove,
			ontouchend: () => end(false),
			ontouchcancel: () => end(true),
		} satisfies Props,
		get style() {
			const { x, y } = movement;
			const variables = `${ToastRootCssVariables.swipeMovementX}: ${x}px; ${ToastRootCssVariables.swipeMovementY}: ${y}px`;
			// A transition would leave the toast behind the finger.
			return swipe.swiping ? `${variables}; transition: none` : variables;
		},
		ignore(button) {
			buttons.add(button);
			return () => void buttons.delete(button);
		},
		reset() {
			track = null;
			untrack(() => (movement = { x: 0, y: 0 }));
			swipe.reset();
		},
	};
}
