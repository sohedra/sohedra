import { decideTouchMove } from "@sohedra/primitives-core/drawer";
import type { SwipeDirection } from "@sohedra/primitives-core/foundation/gesture";
import { on } from "svelte/events";

import { getScrollMetrics, type ScrollAxis } from "../../foundation/gesture/index.js";
import { ownerDocument } from "../../foundation/kernel/index.js";
import type { DrawerVirtualKeyboard } from "./drawer-context.js";
import {
	type DrawerTouchTrack,
	shouldIgnoreSwipeForTextSelection,
} from "./drawer-viewport-touch.js";

/** What the document's touch-move listener reads and writes of the Viewport's touch. */
export interface ViewportTouchMoveView {
	readonly nestedDrawerOpen: boolean;
	readonly axis: ScrollAxis;
	readonly direction: SwipeDirection;
	/** The current touch (written back after each move). */
	touch: DrawerTouchTrack | null;
	/** Whether the current touch never swipes. */
	readonly ignored: boolean;
	readonly virtualKeyboard: DrawerVirtualKeyboard | null;
	readonly moveNative: (event: TouchEvent, currentTarget: HTMLElement) => void;
}

/**
 * Listens to the document's touch moves in the capture phase while the drawer is open, and applies
 * core's `decideTouchMove`: a move the swipe owns is claimed (the page doesn't scroll, the move
 * isn't dispatched further) and fed to the swipe. Returns the cleanup.
 */
export function connectViewportTouchMove(
	root: HTMLElement,
	scope: ViewportTouchMoveView,
): () => void {
	const doc = ownerDocument(root);

	// The touch's scroll container along the drawer's axis, as the decision reads it.
	function scrollFacts(state: DrawerTouchTrack) {
		const target = state.scrollTarget;
		if (!target || target === doc.documentElement || target === doc.body) {
			return null;
		}
		return getScrollMetrics(target, scope.axis);
	}

	return on(
		doc,
		"touchmove",
		(event: TouchEvent) => {
			// The virtual keyboard tells a tap from a drag even when the swipe claims the move.
			scope.virtualKeyboard?.onTouchMove(event);
			if (scope.ignored) {
				return;
			}
			const state = scope.touch;
			const touch = event.touches[0];
			if (!touch || !state) {
				return;
			}
			const move = decideTouchMove(state, {
				point: { x: touch.clientX, y: touch.clientY },
				touchCount: event.touches.length,
				cancelable: event.cancelable,
				passThrough: scope.nestedDrawerOpen || shouldIgnoreSwipeForTextSelection(doc, root),
				axis: scope.axis,
				direction: scope.direction,
				scroll: scrollFacts(state),
			});
			// The state first: the swipe the move feeds reads it.
			scope.touch = move.state;
			if (move.preventDefault) {
				event.preventDefault();
			}
			if (move.claim) {
				event.stopPropagation();
			}
			if (move.feed) {
				scope.moveNative(event, root);
			}
		},
		{ passive: false, capture: true },
	);
}
