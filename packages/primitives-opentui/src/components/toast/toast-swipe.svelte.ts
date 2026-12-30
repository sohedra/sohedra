import type { MouseEvent } from "@opentui/core";
import {
	moveSwipe,
	releaseSwipe,
	startSwipe,
	swipeMovement,
	type SwipeTrack,
} from "@sohedra/primitives-core/foundation/gesture";
import type { ToastRootStore } from "@sohedra/primitives-core/toast";
import { useRenderer } from "@sohedra/svelte-opentui";
import { untrack } from "svelte";

import { startsSwipe, toCells, toPixels } from "../../foundation/gesture/index.js";
import type { OpenTUITypes, Props } from "../../foundation/kernel/index.js";
import type { ToastSwipe } from "./toast-types.js";

const AT_REST = { x: 0, y: 0, scale: 1 };

/**
 * Dragging a toast away with the mouse: it follows, and the release closes it or lets it go back. Call it
 * once while the Root starts.
 */
export function useToastSwipe(root: ToastRootStore<OpenTUITypes>): ToastSwipe {
	const renderer = useRenderer();
	const { swipe } = root;
	let track: SwipeTrack | null = null;
	let last = { x: 0, y: 0 };
	let movement = $state.raw({ x: 0, y: 0 });

	function onMouseDown(event: MouseEvent) {
		track = null;
		if (root.swipeDirections.length === 0 || !startsSwipe(renderer, event)) return;
		last = toPixels(event);
		track = startSwipe(last, AT_REST);
	}

	function onMouseDrag(event: MouseEvent) {
		if (!track) return;
		const point = toPixels(event);
		const { direction, real } = track;
		const move = { ...point, movementX: point.x - last.x, movementY: point.y - last.y };
		last = point;
		track = moveSwipe(track, move, root.swipeDirections, { keepPressStart: true });
		if (track.real && !real) {
			swipe.start();
		}
		if (track.direction !== direction) {
			swipe.directionChanged(track.direction);
		}
		movement = swipeMovement(track);
	}

	function onMouseUp() {
		if (!track) return;
		const dismissed = releaseSwipe(track, root.swipeDirections, false);
		track = null;
		swipe.end(dismissed);
		if (dismissed) {
			root.close();
		} else {
			movement = { x: 0, y: 0 };
		}
	}

	return {
		props: { onMouseDown, onMouseDrag, onMouseUp },
		get after(): Props {
			const { x, y } = toCells(movement);
			return { ...(x !== 0 && { translateX: x }), ...(y !== 0 && { translateY: y }) };
		},
		reset() {
			track = null;
			untrack(() => (movement = { x: 0, y: 0 }));
		},
	};
}
