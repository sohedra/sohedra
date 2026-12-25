import type {
	SwipeMoveEvent,
	SwipeStartEvent,
	DrawerSwipeOptions,
	DrawerSwipeProgressDetails,
} from "./drawer-types.js";
export type {
	DrawerSwipeOptions,
	DrawerSwipeProgressDetails,
	DrawerSwipeRelease,
} from "./drawer-types.js";
import { arbitrateTouchAxis, type DrawerTouchAxisTrack } from "@sohedra/primitives-core/drawer";
import {
	type SwipeDirection,
	type SwipeDismissal,
	swipeMovement,
} from "@sohedra/primitives-core/foundation/gesture";
import type { Point } from "@sohedra/primitives-core/foundation/kernel";

import { getElementAtPoint, getElementTransform } from "../../foundation/gesture/index.js";
import { changePointerCapture, getTarget, ownerDocument } from "../../foundation/kernel/index.js";
import {
	axisOf,
	findGestureScrollTarget,
	hasCrossAxisGestureTarget,
	isTouchLike,
	nativeOf,
	primaryDirectionOf,
	primaryPosition,
} from "./drawer-swipe-dom.js";
import { DrawerSwipeSession } from "./drawer-swipe-session.js";
import { checkSwipeStart, pendingScrollEdge } from "./drawer-swipe-start.js";
import { SwipeStyleWriter } from "./drawer-swipe-style.js";

/**
 * The swipe wiring Drawer.Viewport and Drawer.SwipeArea share: pointer and touch handlers that
 * start a gesture (possibly pending until `canStart`, a scroll edge or the swipe's axis winning a
 * touch over a cross-axis gesture target allows it), feed every move to core's swipe math, write
 * the drag onto the element and report its progress, and decide the release with `onRelease` or
 * the threshold. `swipe` holds the settled state.
 */
export function useDrawerSwipe(swipe: SwipeDismissal, options: DrawerSwipeOptions) {
	// Local bookkeeping: the gesture, read and written by the handlers only.
	const session = new DrawerSwipeSession();
	const styles = new SwipeStyleWriter();
	let swiping = false;
	let sawPrimaryButtons = false;
	let touchAxis: DrawerTouchAxisTrack | null = null;

	const directions = () => options.directions;
	const primaryDirection = () => primaryDirectionOf(directions());
	const scrollAxis = () => axisOf(directions());
	const element = () => options.element;
	const trackDrag = () => options.trackDrag ?? true;
	const defaultThreshold = () => {
		const value = options.swipeThreshold;
		return Math.max(0, typeof value === "number" ? value : 40);
	};

	function setSwiping(next: boolean) {
		if (swiping === next) {
			return;
		}
		swiping = next;
		if (next) {
			swipe.start();
		} else {
			swipe.end(undefined);
		}
		options.onSwipingChange?.(next);
	}

	function resolveThreshold(direction: SwipeDirection | undefined) {
		session.resolveThreshold(options.swipeThreshold, element(), direction);
	}

	function writeDrag(active: boolean) {
		styles.write(trackDrag() ? element() : null, session.track, active, options.movementCssVars);
	}

	function updateProgress(next: number, details?: DrawerSwipeProgressDetails) {
		const value = session.takeProgress(next, details);
		if (value !== null) {
			options.onProgress?.(value, details);
		}
	}

	function startAt(
		event: SwipeMoveEvent,
		position: Point,
		{ ignoreScrollable = false }: { readonly ignoreScrollable?: boolean } = {},
	): boolean {
		const node = element();
		const check = checkSwipeStart(event, position, node, {
			axis: scrollAxis(),
			ignoreScrollable,
			ignoreSelectorWhenTouch: options.ignoreSelectorWhenTouch ?? true,
			ignoreScrollableAncestors: options.ignoreScrollableAncestors ?? false,
		});
		session.fromScrollable = check.fromScrollable;
		if (!check.allowed) {
			return false;
		}
		session.lastMove = position;
		session.begin(
			position,
			node ? getElementTransform(node) : { x: 0, y: 0, scale: 1 },
			event.timeStamp,
			defaultThreshold(),
		);
		if (node) {
			session.measure(node.offsetWidth, node.offsetHeight);
			resolveThreshold(primaryDirection());
			if (!("touches" in event)) {
				changePointerCapture(node, event.pointerId, "setPointerCapture");
			}
		}
		options.onSwipeStart?.(nativeOf(event));
		setSwiping(true);
		updateProgress(0);
		writeDrag(true);
		return true;
	}

	/** A touch's arbitration against a gesture along the other axis, from where it started. */
	function startTouchAxis(event: TouchEvent, position: Point): DrawerTouchAxisTrack {
		const node = element();
		const body = ownerDocument(node).body;
		const atPoint = getElementAtPoint(node?.getRootNode(), position.x, position.y);
		const crossAxis = scrollAxis() === "vertical" ? "horizontal" : "vertical";
		return {
			start: position,
			hasCrossAxisGestureTarget:
				body !== null && hasCrossAxisGestureTarget(getTarget(event), atPoint, body, crossAxis),
			allowSwipe: null,
			preserveNativeCrossAxisScroll: false,
			drawerAxisAttributed: false,
		};
	}

	function cancel(event: PointerEvent) {
		touchAxis = null;
		session.resetPending();
		if (!swiping) {
			return;
		}
		setSwiping(false);
		session.snapBack(true);
		swipe.directionChanged(undefined);
		sawPrimaryButtons = false;
		writeDrag(false);
		const node = element();
		if (node) {
			changePointerCapture(node, event.pointerId, "releasePointerCapture");
		}
		updateProgress(0, { deltaX: 0, deltaY: 0, direction: undefined });
		options.onCancel?.(event);
	}

	function moveCore(event: SwipeMoveEvent, position: Point, movement: Point) {
		if (!options.enabled || !swiping || !session.track) {
			return;
		}
		if (isTouchLike(event) && !session.fromScrollable) {
			const boundary = event.currentTarget as HTMLElement;
			if (findGestureScrollTarget(getTarget(nativeOf(event)), boundary, scrollAxis())) {
				return;
			}
		}
		if (!("touches" in event)) {
			// Keeps Safari from selecting text.
			event.preventDefault();
		}
		const changes = session.advance(position, movement, directions(), event.timeStamp, trackDrag());
		const track = session.track;
		if (changes.intendedChanged) {
			resolveThreshold(track.intended);
		}
		if (changes.directionChanged) {
			swipe.directionChanged(track.direction);
		}
		if (changes.offsetChanged) {
			writeDrag(true);
		}
		updateProgress(
			session.progressTowards(primaryDirection() ?? track.intended),
			session.details(),
		);
	}

	function end(event: PointerEvent | TouchEvent) {
		if (!options.enabled) {
			return;
		}
		touchAxis = null;
		const releaseDetails = session.details();
		const track = session.track;
		if (!swiping || !track) {
			session.resetPending();
			updateProgress(0, releaseDetails);
			return;
		}
		setSwiping(false);
		session.resetPending();
		sawPrimaryButtons = false;
		const node = element();
		if (node && !("touches" in event)) {
			changePointerCapture(node, event.pointerId, "releasePointerCapture");
		}
		const movement = swipeMovement(track);
		const decision = options.onRelease?.({
			event,
			direction: track.intended,
			deltaX: movement.x,
			deltaY: movement.y,
			...session.releaseVelocity(event.timeStamp),
		});
		const dismissDirection = session.dismissDirection(decision, directions(), primaryDirection());
		if (!dismissDirection) {
			session.snapBack(false);
			swipe.directionChanged(undefined);
			writeDrag(false);
			updateProgress(0, releaseDetails);
			return;
		}
		swipe.directionChanged(dismissDirection);
		writeDrag(false);
		options.onDismiss?.(event, dismissDirection);
	}

	function startPending(event: SwipeMoveEvent, position: Point) {
		if (!isTouchLike(event) && (event.defaultPrevented || nativeOf(event).defaultPrevented)) {
			session.resetPending();
			return;
		}
		if (options.canStart && !options.canStart(position, nativeOf(event))) {
			return;
		}
		const start = session.pendingStart;
		const node = element();
		const edge =
			isTouchLike(event) && start && node
				? pendingScrollEdge(event, position, start, node, directions(), scrollAxis())
				: null;
		if (edge === false) {
			return;
		}
		const fromEdge = edge === true;
		if (!startAt(event, position, { ignoreScrollable: fromEdge })) {
			return;
		}
		session.clearPending();
		// With no element following the drag, a touch keeps its travel from the start too.
		if (start && (fromEdge || (isTouchLike(event) && !trackDrag()))) {
			// Keeps the travel between the touch and the move that started the swipe (a quick flick).
			session.anchor(start, trackDrag() ? undefined : session.pendingStartTime);
			session.lastMove = start;
		} else {
			session.fromScrollable = false;
		}
	}

	function move(event: SwipeMoveEvent) {
		const position = primaryPosition(event);
		if (!position) {
			return;
		}
		// Over a cross-axis gesture target, the swipe waits until its own axis wins the touch.
		if (touchAxis && !swiping && "touches" in event) {
			// A passive listener can't tell a move the browser committed to a native scroll.
			const arbitration = arbitrateTouchAxis(
				touchAxis,
				position,
				true,
				scrollAxis() === "vertical",
			);
			touchAxis = arbitration.state;
			if (arbitration.yieldMove) {
				return;
			}
		}
		let endAfterMove = false;
		if (!("touches" in event)) {
			const primary = event.buttons % 2 === 1;
			sawPrimaryButtons ||= primary;
			// A non-primary button taking over (a right click) cancels the drag.
			if (event.buttons !== 0 && !primary) {
				cancel(event);
				return;
			}
			// A move with no buttons after the press is the release (a fast trackpad flick).
			if (event.buttons === 0 && sawPrimaryButtons) {
				if (!swiping) {
					end(event);
					return;
				}
				endAfterMove = true;
			}
		}
		if (!swiping && session.pending) {
			startPending(event, position);
		}
		const movement = session.lastMove
			? { x: position.x - session.lastMove.x, y: position.y - session.lastMove.y }
			: { x: 0, y: 0 };
		session.lastMove = position;
		moveCore(event, position, movement);
		if (endAfterMove && !("touches" in event)) {
			end(event as PointerEvent);
		}
	}

	function start(event: SwipeStartEvent) {
		// A press a part's own handler prevented isn't a swipe.
		if (!options.enabled || event.defaultPrevented) {
			return;
		}
		if (!("touches" in event) && event.button !== 0) {
			return;
		}
		const position = primaryPosition(event);
		if (!position) {
			return;
		}
		session.pending = true;
		session.pendingStart = position;
		session.pendingStartTime = event.timeStamp;
		session.fromScrollable = false;
		sawPrimaryButtons = !("touches" in event);
		touchAxis =
			"touches" in event && (options.arbitrateTouches ?? true)
				? startTouchAxis(event, position)
				: null;
		if (options.canStart && !options.canStart(position, event)) {
			return;
		}
		if (touchAxis?.hasCrossAxisGestureTarget) {
			return;
		}
		if (startAt(event, position)) {
			session.clearPending();
		}
	}

	return {
		start,
		move,
		end,
		/** Feeds a touch move the Viewport claimed in its capture listener. */
		moveNative(nativeEvent: TouchEvent, currentTarget: HTMLElement) {
			move({
				touches: nativeEvent.touches,
				currentTarget,
				nativeEvent,
				defaultPrevented: nativeEvent.defaultPrevented,
				timeStamp: nativeEvent.timeStamp,
			});
		},
		/** Returns the element and the gesture to rest. */
		reset() {
			touchAxis = null;
			setSwiping(false);
			swipe.reset();
			updateProgress(0);
			session.reset(defaultThreshold());
			session.resetPending();
			sawPrimaryButtons = false;
			writeDrag(false);
		},
	};
}
