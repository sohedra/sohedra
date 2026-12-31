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
import type { LynxMouseEvent, LynxTouchEvent } from "@sohedra/svelte-lynx";

import { isOnPressable } from "../../foundation/button/index.js";
import { layout, lynxPlatform, type LynxTypes, TAP_WITHIN } from "../../foundation/kernel/index.js";
import { isPressTaken, useMousePress } from "../../foundation/press/index.js";
import { DrawerBackdropCssVariables, DrawerPopupCssVariables } from "./drawer-attributes.js";
import { FingerScrollers, NO_SCROLLERS } from "./drawer-scrollers.js";
import type { DrawerSwipe } from "./drawer-types.js";

/** Lynx doesn't say where a `transform` put the popup: the CSS variables count from its place. */
const AT_REST = { x: 0, y: 0, scale: 1 };
const NO_MOVEMENT: Point = { x: 0, y: 0 };
/** How far a finger goes before its axis is taken for the one it means. */
const SETS_OUT_AFTER = 5;

type DragEvent = LynxTouchEvent | LynxMouseEvent;

/** Where the finger that moved, or the mouse, is. */
function pointOf(event: DragEvent): Point | null {
	const at = "changedTouches" in event ? event.changedTouches[0] : event;
	return at ? { x: at.pageX, y: at.pageY } : null;
}

/**
 * Swiping a drawer: its popup follows a finger, or a desktop's mouse, by its CSS variables, and the release
 * closes the drawer, takes it to a snap point or lets it go back. Call it once while the Root starts.
 */
export function useDrawerSwipe(drawer: DrawerStore<LynxTypes>): DrawerSwipe {
	const { swipe, dialog, stack } = drawer;
	const { popup } = dialog;
	let session: SwipeSession = idleSwipeSession(0);
	/** Where the finger was last, while one is down on the popup. */
	let last: Point | null = null;
	/** The scrollers under the finger. Android says nothing when one of them takes the finger. */
	let under = NO_SCROLLERS;
	let movement = $state.raw(NO_MOVEMENT);
	let dragProgress = $state(0);
	let cancelCheck: (() => void) | undefined;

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
		if (swipe.swiping) {
			rest();
		}
	}

	function start(event: DragEvent) {
		// Lynx tells no end of a touch whose element went away: the next one ends it.
		abandon();
		const point = pointOf(event);
		const isOnPopup = popup.popupElement?.contains(event.target) ?? false;
		if (!point || !isOnPopup || !popup.open || dialog.nestedOpenDrawerCount > 0) return;
		if (isPressTaken(event)) return;
		const size = popupSize();
		const threshold = getBaseSwipeThreshold(size.along);
		session = beginSwipeSession(session, point, AT_REST, event.timestamp, threshold, size);
		last = point;
		// A mouse scrolls nothing as it drags.
		under =
			"changedTouches" in event
				? new FingerScrollers(popup.popupElement!, event.target)
				: NO_SCROLLERS;
	}

	function move(event: DragEvent) {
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
			if (!under.isKnown) return;
			const distance = drawer.vertical ? point.y - track.start.y : point.x - track.start.x;
			if (under.scrolls(drawer.vertical, distance)) {
				last = null;
				return;
			}
			swipe.start();
		}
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

	function end(event: DragEvent) {
		if (last && !under.isKnown) {
			// A quick fling is over before Lynx has answered.
			const asked = under;
			void asked.answer.then(() => {
				if (asked !== under) return;
				move(event);
				end(event);
			});
			return;
		}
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
			if (details.isCanceled) {
				rest();
			} else {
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
			if (direction) {
				close(direction);
			} else {
				rest();
			}
		}
	}

	const detailsOf = (event: DragEvent) =>
		createChangeEventDetails<typeof REASONS.swipe, {}, LynxTypes>(REASONS.swipe, event);

	/** Closes the drawer from where the finger let go of it. `putBack` undoes what the release changed. */
	function dismiss(event: DragEvent, direction: SwipeDirection, putBack?: () => void) {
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
			cancelCheck = lynxPlatform.scheduler.frame(() => {
				if (drawer.open) {
					stay();
				}
			});
		}
	}
	$effect(() => () => cancelCheck?.());

	const mouse = useMousePress({
		start(event) {
			// A mouse presses a control, and drags what is beside it.
			const { popupElement } = popup;
			if (popupElement && !isOnPressable(popupElement, event.target)) {
				start(event);
			}
		},
		move,
		end,
	});

	// Lynx also takes a drag of up to 50 px for a tap on what it began on, which presses nothing.
	let catchesTap = $state(false);
	watch(
		() => swipe.swiping,
		(isSwiping) => {
			if (!isSwiping) return lynxPlatform.scheduler.timeout(() => (catchesTap = false), TAP_WITHIN);
			catchesTap = true;
		},
		{ lazy: true },
	);

	// An opening starts at rest: nothing is left of the swipe that closed the drawer. One that closes under
	// the finger goes from where it is, and the finger decides nothing more.
	watch.pre(
		() => popup.open,
		(isOpen) => {
			last = null;
			if (!isOpen) {
				if (swipe.swiping) {
					swipe.end(undefined);
				}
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
		get props() {
			return {
				ontouchstart: start,
				ontouchmove: move,
				ontouchend: end,
				// A scroller in the popup took the finger over.
				ontouchcancel: abandon,
				oncatchtapcapture: catchesTap ? () => {} : undefined,
				...mouse,
			};
		},
		get isDismissal() {
			return !swipe.swiping && swipe.direction !== undefined;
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
