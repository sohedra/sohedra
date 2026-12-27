import {
	decideDrawerRelease,
	type DrawerStore,
	getBaseSwipeThreshold,
	getSnapPointSwipeMovement,
	getSwipeReleaseStrength,
	MIN_SWIPE_THRESHOLD,
	snapPointOffsetProgress,
} from "@sohedra/primitives-core/drawer";
import {
	advanceSwipeSession,
	beginSwipeSession,
	getDisplacement,
	idleSwipeSession,
	type SwipeDirection,
	swipeMovement,
	type SwipeSession,
	swipeSessionDismissDirection,
	swipeSessionProgress,
	swipeSessionReleaseVelocity,
} from "@sohedra/primitives-core/foundation/gesture";
import {
	createChangeEventDetails,
	type Point,
	REASONS,
	watch,
} from "@sohedra/primitives-core/foundation/kernel";
import { clamp } from "@sohedra/primitives-core/foundation/number";
import type { LynxTouchEvent } from "@sohedra/svelte-lynx";

import { layout, lynxPlatform, type LynxTypes } from "../../foundation/kernel/index.js";
import { DrawerBackdropCssVariables, DrawerPopupCssVariables } from "./drawer-attributes.js";
import type { DrawerSwipe } from "./drawer-types.js";

/** Lynx doesn't say where a `transform` put the popup: the CSS variables count from its place. */
const AT_REST = { x: 0, y: 0, scale: 1 };
const NO_MOVEMENT: Point = { x: 0, y: 0 };
/** How far a finger goes before its axis is taken for the one it means. */
const SETS_OUT_AFTER = 5;

/** Where the finger that moved is. */
function pointOf({ changedTouches: [touch] }: LynxTouchEvent): Point | null {
	return touch ? { x: touch.pageX, y: touch.pageY } : null;
}

/**
 * Swiping a drawer: its popup follows a finger by its CSS variables, and the release closes the drawer,
 * takes it to a snap point or lets it go back. Call it once while the Root starts.
 */
export function useDrawerSwipe(drawer: DrawerStore<LynxTypes>): DrawerSwipe {
	const { swipe, dialog, stack } = drawer;
	const { popup } = dialog;
	let session: SwipeSession = idleSwipeSession(0);
	/** Where the finger was last, while one is down on the popup. */
	let last: Point | null = null;
	let movement = $state.raw(NO_MOVEMENT);
	let dragProgress = $state(0);

	const popupSize = () => {
		const { width = 0, height = 0 } = popup.popupElement
			? (layout.get(popup.popupElement) ?? {})
			: {};
		return { width, height, along: drawer.vertical ? height : width };
	};

	/** The popup goes back to where its snap point puts it, or to its place. */
	function rest() {
		movement = NO_MOVEMENT;
		dragProgress = 0;
		swipe.end(undefined);
		stack.reportSwiping(false);
	}

	/** The finger is another's, or away: the popup goes back. */
	function abandon() {
		last = null;
		if (swipe.swiping) rest();
	}

	function ontouchstart(event: LynxTouchEvent) {
		// Lynx tells no end of a touch whose element went away: the next one ends it.
		abandon();
		const point = pointOf(event);
		const isOnPopup = popup.popupElement?.contains(event.target) ?? false;
		if (!point || !isOnPopup || !popup.open || dialog.nestedOpenDrawerCount > 0) return;
		const size = popupSize();
		const threshold = getBaseSwipeThreshold(size.along);
		session = beginSwipeSession(session, point, AT_REST, event.timestamp, threshold, size);
		last = point;
	}

	function ontouchmove(event: LynxTouchEvent) {
		const point = pointOf(event);
		if (!last || !point) return;
		const step = { x: point.x - last.x, y: point.y - last.y };
		const { swipeDirections } = drawer;
		({ session } = advanceSwipeSession(
			session,
			point,
			step,
			swipeDirections,
			event.timestamp,
			true,
		));
		last = point;
		const { track } = session;
		if (!track) return;
		if (!swipe.swiping) {
			const x = Math.abs(point.x - track.start.x);
			const y = Math.abs(point.y - track.start.y);
			if (Math.max(x, y) < SETS_OUT_AFTER) return;
			// One along the other axis is not the drawer's: a slider's, say.
			if (drawer.vertical ? x > y : y > x) {
				last = null;
				return;
			}
			swipe.start();
		}
		swipe.directionChanged(track.direction);
		follow(swipeMovement(track));
	}

	/** Shows the drag `to`, on the popup and by its progress. */
	function follow(to: Point) {
		const { snapPointRange: range, activeSnapPointOffset, swipeDirection } = drawer;
		const isSnapping = swipeDirection === "down" && drawer.hasSnapPoints;
		movement = isSnapping
			? { x: 0, y: getSnapPointSwipeMovement(activeSnapPointOffset ?? 0, to.y) }
			: to;
		if (range && stack.popupHeight > 0) {
			const offset = (activeSnapPointOffset ?? range.minOffset) + to.y;
			dragProgress = snapPointOffsetProgress(range, clamp(offset, 0, stack.popupHeight));
		} else {
			dragProgress = clamp(swipeSessionProgress(session, swipeDirection), 0, 1);
		}
		if (Math.abs(getDisplacement(swipeDirection, to.x, to.y)) >= MIN_SWIPE_THRESHOLD) {
			stack.reportSwiping(true);
		}
	}

	function ontouchend(event: LynxTouchEvent) {
		if (!last) return;
		last = null;
		const { track } = session;
		if (!swipe.swiping || !track) return;
		const { x: deltaX, y: deltaY } = swipeMovement(track);
		const gesture = {
			direction: track.intended,
			deltaX,
			deltaY,
			...swipeSessionReleaseVelocity(session, event.timestamp),
		};
		const decision = decideDrawerRelease({
			...gesture,
			swipeDirection: drawer.swipeDirection,
			popupSize: popupSize().along,
			hasSnapPoints: drawer.hasSnapPoints,
			popupHeight: stack.popupHeight,
			snapPoints: drawer.resolvedSnapPoints,
			activeSnapPointOffset: drawer.activeSnapPointOffset,
			snapToSequentialPoints: drawer.snapToSequentialPoints,
		});
		const { activeSnapPoint, swipeDirection } = drawer;
		const base = drawer.vertical && drawer.hasSnapPoints ? (drawer.activeSnapPointOffset ?? 0) : 0;
		const close = (direction: SwipeDirection, putBack?: () => void) => {
			drawer.setSwipeStrength(getSwipeReleaseStrength(direction, popupSize().along, base, gesture));
			dismiss(event, direction, putBack);
		};
		if (decision.type === "close") {
			close(decision.direction);
		} else if (decision.type === "snap") {
			drawer.setActiveSnapPoint(decision.point.value, detailsOf(event));
			rest();
		} else if (decision.type === "close-from-snap") {
			const details = detailsOf(event);
			drawer.setActiveSnapPoint(null, details);
			if (details.isCanceled) rest();
			else {
				close(swipeDirection, () => {
					drawer.setActiveSnapPoint(activeSnapPoint, detailsOf(event));
				});
			}
		} else {
			const isUndecided = decision.type === "default";
			const directions = drawer.swipeDirections;
			const direction = isUndecided
				? swipeSessionDismissDirection(session, undefined, directions, swipeDirection)
				: undefined;
			if (direction) close(direction);
			else rest();
		}
	}

	const detailsOf = (event: LynxTouchEvent) =>
		createChangeEventDetails<typeof REASONS.swipe, {}, LynxTypes>(REASONS.swipe, event);

	/** Closes the drawer from where the finger let go of it. `putBack` undoes what the release changed. */
	function dismiss(event: LynxTouchEvent, direction: SwipeDirection, putBack?: () => void) {
		const stay = () => {
			putBack?.();
			drawer.setSwipeStrength(null);
			rest();
		};
		const details = detailsOf(event);
		drawer.setOpen(false, details);
		if (details.isCanceled) {
			stay();
			return;
		}
		swipe.end(direction);
		stack.reportSwiping(false);
		// A controlled `open` may not have followed yet.
		if (drawer.open) {
			lynxPlatform.scheduler.frame(() => {
				if (drawer.open) stay();
			});
		}
	}

	// An opening starts at rest: nothing is left of the swipe that closed the drawer. One that closes under
	// the finger goes from where it is, and the finger decides nothing more.
	watch.pre(
		() => popup.open,
		(isOpen) => {
			last = null;
			if (!isOpen) {
				if (swipe.swiping) swipe.end(undefined);
				stack.reportSwiping(false);
				return;
			}
			drawer.setSwipeStrength(null);
			swipe.reset();
			movement = NO_MOVEMENT;
			dragProgress = 0;
		},
		{ lazy: true },
	);

	const progress = $derived.by(() => {
		if (!popup.open || dialog.nestedInDialog) return 0;
		return swipe.swiping ? dragProgress : (drawer.snapPointProgress ?? 0);
	});
	// A transition would leave the popup behind the finger.
	const still = $derived(swipe.swiping ? "; transition: none" : "");
	const strength = $derived(
		`${DrawerPopupCssVariables.swipeStrength}: ${drawer.popupSwipeStrength}`,
	);

	return {
		props: {
			ontouchstart,
			ontouchmove,
			ontouchend,
			// A scroller in the popup took the finger over.
			ontouchcancel: abandon,
		},
		get popupStyle() {
			const { swipeMovementX, swipeMovementY } = DrawerPopupCssVariables;
			return `${swipeMovementX}: ${movement.x}px; ${swipeMovementY}: ${movement.y}px; ${strength}${still}`;
		},
		get backdropStyle() {
			const { swipeProgress, swipeRemaining } = DrawerBackdropCssVariables;
			return `${swipeProgress}: ${progress}; ${swipeRemaining}: ${1 - progress}; ${strength}${still}`;
		},
	};
}
