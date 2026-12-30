import type { MouseEvent, Renderable } from "@opentui/core";
import {
	decideDrawerRelease,
	type DrawerStore,
	getBaseSwipeThreshold,
	getSnapPointSwipeMovement,
	MIN_SWIPE_THRESHOLD,
} from "@sohedra/primitives-core/drawer";
import {
	advanceSwipeSession,
	beginSwipeSession,
	getDisplacement,
	idleSwipeSession,
	swipeMovement,
	type SwipeSession,
	swipeSessionDismissDirection,
	swipeSessionReleaseVelocity,
} from "@sohedra/primitives-core/foundation/gesture";
import {
	createChangeEventDetails,
	type Point,
	REASONS,
	watch,
} from "@sohedra/primitives-core/foundation/kernel";
import { useRenderer } from "@sohedra/svelte-opentui";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

import { startsSwipe, toCells, toPixels } from "../../foundation/gesture/index.js";
import { type OpenTUITypes, usePlatform } from "../../foundation/kernel/index.js";
import { isContent } from "./drawer-content-marks.js";
import type { DrawerSwipe } from "./drawer-types.js";

const AT_REST = { x: 0, y: 0, scale: 1 };
const NO_MOVEMENT: Point = { x: 0, y: 0 };

/** Boundary: the Popup is a box, or what a `render` snippet put in its place. */
const boxOf = (element: OpenTUIElement | null) =>
	(element?.renderable ?? null) as Renderable | null;

/**
 * Dragging a drawer that lies in a Viewport with the mouse: its popup follows, and the release closes the
 * drawer, takes it to a snap point or lets it go back. Call it once while the Popup starts.
 */
export function useDrawerSwipe(drawer: DrawerStore<OpenTUITypes>): DrawerSwipe {
	const renderer = useRenderer();
	const { scheduler } = usePlatform();
	const { swipe, dialog, stack } = drawer;
	const { popup } = dialog;
	/** Where the button went down on the popup, until it is let go or drags something else. */
	let pressedAt: Point | null = null;
	let last: Point = NO_MOVEMENT;
	let session: SwipeSession = idleSwipeSession(0);
	let movement = $state.raw(NO_MOVEMENT);

	const pointOf = ({ x, y }: MouseEvent) => toPixels({ x, y });
	const rows = (count: number) => toPixels({ x: 0, y: count }).y;
	const detailsOf = (event: MouseEvent) =>
		createChangeEventDetails<typeof REASONS.swipe, {}, OpenTUITypes>(REASONS.swipe, event);

	function rest() {
		movement = NO_MOVEMENT;
		swipe.end(undefined);
		stack.reportSwiping(false);
	}

	function onMouseDown(event: MouseEvent) {
		pressedAt = null;
		if (!popup.open || !drawer.viewportElement || dialog.nestedOpenDrawerCount > 0) return;
		if (startsSwipe(renderer, event, isContent)) {
			pressedAt = pointOf(event);
		}
	}

	function onMouseDrag(event: MouseEvent) {
		if (!pressedAt) return;
		const point = pointOf(event);
		const time = scheduler.now();
		if (!swipe.swiping) {
			const x = Math.abs(point.x - pressedAt.x);
			const y = Math.abs(point.y - pressedAt.y);
			// One along the other axis is not the drawer's.
			if (drawer.vertical ? x > y : y > x) {
				pressedAt = null;
				return;
			}
			const box = boxOf(popup.popupElement)!;
			const { x: width, y: height } = toPixels({ x: box.width, y: box.height });
			const threshold = getBaseSwipeThreshold(drawer.vertical ? height : width);
			session = beginSwipeSession(session, pressedAt, AT_REST, time, threshold, { width, height });
			last = pressedAt;
			swipe.start();
		}
		const step = { x: point.x - last.x, y: point.y - last.y };
		last = point;
		({ session } = advanceSwipeSession(session, point, step, drawer.swipeDirections, time, false));
		follow(swipeMovement(session.track!));
	}

	function follow(to: Point) {
		const isSnapping = drawer.swipeDirection === "down" && drawer.hasSnapPoints;
		const offset = rows(drawer.activeSnapPointOffset ?? 0);
		movement = isSnapping ? { x: 0, y: getSnapPointSwipeMovement(offset, to.y) } : to;
		if (Math.abs(getDisplacement(drawer.swipeDirection, to.x, to.y)) >= MIN_SWIPE_THRESHOLD) {
			stack.reportSwiping(true);
		}
	}

	function onMouseUp(event: MouseEvent) {
		pressedAt = null;
		const { track } = session;
		if (!swipe.swiping || !track) return;
		const { x: deltaX, y: deltaY } = swipeMovement(track);
		const { size } = session;
		const decision = decideDrawerRelease({
			direction: track.intended,
			deltaX,
			deltaY,
			...swipeSessionReleaseVelocity(session, scheduler.now()),
			swipeDirection: drawer.swipeDirection,
			popupSize: drawer.vertical ? size.height : size.width,
			hasSnapPoints: drawer.hasSnapPoints,
			popupHeight: rows(stack.popupHeight),
			snapPoints: drawer.resolvedSnapPoints.map(({ value, height, offset }) => ({
				value,
				height: rows(height),
				offset: rows(offset),
			})),
			activeSnapPointOffset:
				drawer.activeSnapPointOffset === null ? null : rows(drawer.activeSnapPointOffset),
			snapToSequentialPoints: drawer.snapToSequentialPoints,
		});
		const { activeSnapPoint, swipeDirections, swipeDirection } = drawer;
		if (decision.type === "snap") {
			drawer.setActiveSnapPoint(decision.point.value, detailsOf(event));
			rest();
		} else if (decision.type === "close-from-snap") {
			const details = detailsOf(event);
			drawer.setActiveSnapPoint(null, details);
			if (details.isCanceled) {
				rest();
			} else {
				close(event, () => drawer.setActiveSnapPoint(activeSnapPoint, detailsOf(event)));
			}
		} else if (
			decision.type === "close" ||
			(decision.type === "default" &&
				swipeSessionDismissDirection(session, undefined, swipeDirections, swipeDirection))
		) {
			close(event);
		} else {
			rest();
		}
	}

	/** Closes the drawer from where the mouse let go of it. `putBack` undoes what the release changed. */
	function close(event: MouseEvent, putBack?: () => void) {
		const stay = () => {
			putBack?.();
			rest();
		};
		const details = detailsOf(event);
		drawer.setOpen(false, details);
		if (details.isCanceled) {
			stay();
		} else if (drawer.open) {
			// A controlled `open` may not have followed yet.
			scheduler.frame(() => {
				if (drawer.open) {
					stay();
				}
			});
		}
	}

	// A drawer that closes under the mouse goes from where it is, and opens at rest again.
	watch.pre(
		() => popup.open,
		(isOpen) => {
			pressedAt = null;
			swipe.reset();
			stack.reportSwiping(false);
			if (isOpen) {
				movement = NO_MOVEMENT;
			}
		},
		{ lazy: true },
	);

	return {
		props: { onMouseDown, onMouseDrag, onMouseUp },
		get movement() {
			return toCells(movement);
		},
	};
}
