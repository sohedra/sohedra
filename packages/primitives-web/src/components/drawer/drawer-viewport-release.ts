import {
	decideDrawerRelease,
	getSwipeReleaseStrength,
	type DrawerStore,
	type DrawerSnapPoint,
} from "@sohedra/primitives-core/drawer";
import type { SwipeDirection } from "@sohedra/primitives-core/foundation/gesture";
import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { untrack } from "svelte";

import {
	createChangeEventDetails,
	webScheduler,
	type WebTypes,
} from "../../foundation/kernel/index.js";
import type { DrawerSwipeRelease } from "./drawer-swipe.js";
import type { DrawerViewportFeedback } from "./drawer-viewport-feedback.js";

/** The popup's size (px) along a swipe direction. */
export function popupSizeAlong(element: HTMLElement, direction: SwipeDirection): number {
	return direction === "left" || direction === "right" ? element.offsetWidth : element.offsetHeight;
}

/**
 * Drawer.Viewport's release and dismissal: applies core's release decision (dismiss, settle on a
 * snap point, snap back), starts a dismissing release's exit styles at once, and closes the
 * drawer, restoring the snap point when the close is canceled or a controlled `open` keeps it
 * open.
 */
export function createViewportRelease(
	store: DrawerStore<WebTypes>,
	feedback: DrawerViewportFeedback,
	resetSwipe: () => void,
) {
	// The snap point a dismissal from the snap points left, to restore if the close doesn't happen.
	let pendingSnapPoint: DrawerSnapPoint | null | undefined;
	let cancelFrame: (() => void) | null = null;

	function restorePending(event: PointerEvent | TouchEvent) {
		if (pendingSnapPoint !== undefined) {
			store.setActiveSnapPoint(pendingSnapPoint, createChangeEventDetails(REASONS.swipe, event));
		}
		pendingSnapPoint = undefined;
	}

	function onRelease(release: DrawerSwipeRelease): boolean | undefined {
		return untrack(() => {
			const popup = store.dialog.popup.popupElement as HTMLElement | null;
			if (!popup) {
				feedback.clearRelease();
				return undefined;
			}
			const swipeDirection = store.swipeDirection;
			const startRelease = (direction: SwipeDirection) => {
				const vertical = direction === "down" || direction === "up";
				const base = vertical && store.hasSnapPoints ? (store.activeSnapPointOffset ?? 0) : 0;
				feedback.startRelease(
					popup,
					getSwipeReleaseStrength(direction, popupSizeAlong(popup, direction), base, release),
				);
			};
			const decision = decideDrawerRelease({
				...release,
				swipeDirection,
				popupSize: popupSizeAlong(popup, release.direction ?? swipeDirection),
				hasSnapPoints: store.hasSnapPoints,
				popupHeight: store.stack.popupHeight,
				snapPoints: store.resolvedSnapPoints,
				activeSnapPointOffset: store.activeSnapPointOffset,
				snapToSequentialPoints: store.snapToSequentialPoints,
			});
			const details = createChangeEventDetails(REASONS.swipe, release.event);
			const settle = () => {
				// The gesture's trailing progress update may be dropped as unchanged: reset it here.
				feedback.applyProgress(0, true, true);
				feedback.clearRelease();
				return false;
			};
			switch (decision.type) {
				case "default":
					feedback.clearRelease();
					return undefined;
				case "settle":
					feedback.clearRelease();
					return false;
				case "close":
					startRelease(decision.direction);
					return true;
				case "snap":
					store.setActiveSnapPoint(decision.point.value, details);
					return settle();
				case "close-from-snap": {
					const active = store.activeSnapPoint;
					store.setActiveSnapPoint(null, details);
					if (details.isCanceled) {
						return settle();
					}
					pendingSnapPoint = active;
					startRelease(swipeDirection);
					return true;
				}
			}
		});
	}

	function onDismiss(event: PointerEvent | TouchEvent) {
		untrack(() => {
			feedback.clearProgress();
			const details = createChangeEventDetails(REASONS.swipe, event);
			store.setOpen(false, details);
			if (details.isCanceled) {
				restorePending(event);
				resetSwipe();
				feedback.clearRelease();
				return;
			}
			if (store.dialog.popup.open) {
				// A controlled `open` may not have followed yet: check once the change has settled.
				cancelFrame?.();
				cancelFrame = webScheduler.frame(() => {
					cancelFrame = null;
					if (store.dialog.popup.open) {
						restorePending(event);
						feedback.clearRelease();
						resetSwipe();
					} else {
						pendingSnapPoint = undefined;
					}
				});
				return;
			}
			pendingSnapPoint = undefined;
			feedback.setSwipeDismissed(true);
		});
	}

	return {
		onRelease,
		onDismiss,
		/** Cancels a pending check of a controlled close. */
		destroy() {
			cancelFrame?.();
			cancelFrame = null;
		},
	};
}
