import {
	type DrawerProviderStore,
	getSnapPointSwipeMovement,
	MIN_SWIPE_THRESHOLD,
	snapPointOffsetProgress,
	type DrawerStore,
} from "@sohedra/primitives-core/drawer";
import { getDisplacement } from "@sohedra/primitives-core/foundation/gesture";
import { clamp } from "@sohedra/primitives-core/foundation/number";

import type { WebTypes } from "../../foundation/kernel/index.js";
import { TransitionStatusDataAttributes } from "../../foundation/presence/index.js";
import {
	DrawerBackdropCssVariables,
	DrawerPopupCssVariables,
	DrawerPopupDataAttributes,
} from "./drawer-attributes.js";
import type { DrawerSwipeProgressDetails } from "./drawer-swipe.js";

const ENDING_STYLE = TransitionStatusDataAttributes.endingStyle;

/**
 * What a drawer's swipe shows outside the popup's own drag, written straight onto elements (the
 * frame channel): the backdrop's and the provider's progress, the swipe-dismiss marks, the
 * release's early exit styles, and whether the drawer this one is nested in sees it swiping.
 */
export class DrawerViewportFeedback {
	readonly #store: DrawerStore<WebTypes>;
	readonly #provider: DrawerProviderStore | null;
	// Whether the drawer this one is nested in was told it swipes, and the backdrop marked as
	// swiping: bookkeeping.
	#nestedSwipeActive = false;
	#swipingBackdrop: HTMLElement | null = null;

	constructor(store: DrawerStore<WebTypes>, provider: DrawerProviderStore | null) {
		this.#store = store;
		this.#provider = provider;
	}

	get #popup(): HTMLElement | null {
		return this.#store.dialog.popup.popupElement as HTMLElement | null;
	}

	get #backdrop(): HTMLElement | null {
		return this.#store.dialog.backdropElement as HTMLElement | null;
	}

	/** Marks the popup and backdrop as dismissed by a swipe (`data-swipe-dismiss`). */
	setSwipeDismissed(dismissed: boolean): void {
		this.#popup?.toggleAttribute(DrawerPopupDataAttributes.swipeDismiss, dismissed);
		this.#backdrop?.toggleAttribute(DrawerPopupDataAttributes.swipeDismiss, dismissed);
	}

	/**
	 * Marks the backdrop as swiping (`data-swiping`). The marked backdrop is remembered, so the mark
	 * comes off it even after it has unregistered (the drawer unmounting mid-swipe).
	 */
	setBackdropSwiping(swiping: boolean): void {
		const backdrop = swiping ? this.#backdrop : (this.#swipingBackdrop ?? this.#backdrop);
		backdrop?.toggleAttribute(DrawerPopupDataAttributes.swiping, swiping);
		this.#swipingBackdrop = swiping ? backdrop : null;
	}

	/** Undoes a release's early exit styles. */
	clearRelease(): void {
		this.setSwipeDismissed(false);
		this.#popup?.removeAttribute(ENDING_STYLE);
		this.#store.setSwipeStrength(null);
	}

	/**
	 * Starts the exit styles at the release itself, so the popup doesn't sit still until the close
	 * renders: the dismiss mark, the ending style and the release's speed.
	 */
	startRelease(popup: HTMLElement, strength: number | null): void {
		this.finishNestedSwipe();
		this.setSwipeDismissed(true);
		popup.style.removeProperty("transition");
		popup.setAttribute(ENDING_STYLE, "");
		this.#store.setSwipeStrength(strength);
		popup.style.setProperty(
			DrawerPopupCssVariables.swipeStrength,
			strength !== null && Number.isFinite(strength) && strength > 0 ? `${strength}` : "1",
		);
	}

	/** The drawer this one is nested in no longer sees it swiping. */
	finishNestedSwipe(): void {
		if (!this.#nestedSwipeActive) {
			return;
		}
		this.#nestedSwipeActive = false;
		this.#store.stack.reportSwiping(false);
	}

	/** A drag far enough along the drawer's direction makes the parent drawer see it swiping. */
	updateNestedSwipeActive(details: DrawerSwipeProgressDetails | undefined): void {
		if (this.#nestedSwipeActive || !details) {
			return;
		}
		const direction = details.direction ?? this.#store.swipeDirection;
		if (
			Math.abs(getDisplacement(direction, details.deltaX, details.deltaY)) < MIN_SWIPE_THRESHOLD
		) {
			return;
		}
		this.#nestedSwipeActive = true;
		this.#store.stack.reportSwiping(true);
	}

	/**
	 * The Viewport swipe's progress: a nested swipe starts counting, a downward drawer on snap
	 * points moves by its damped snap movement, and with two or more snap points the progress runs
	 * between the two lowest. A parent drawer follows an active drag only.
	 */
	onSwipeProgress(
		progress: number,
		details: DrawerSwipeProgressDetails | undefined,
		swiping: boolean,
	): void {
		const store = this.#store;
		if (swiping) {
			this.updateNestedSwipeActive(details);
		}
		const popup = this.#popup;
		if (swiping && store.swipeDirection === "down" && store.hasSnapPoints && details && popup) {
			popup.style.removeProperty("transform");
			popup.style.setProperty(
				DrawerPopupCssVariables.swipeMovementY,
				`${getSnapPointSwipeMovement(store.activeSnapPointOffset ?? 0, details.deltaY)}px`,
			);
		}
		let resolved = progress;
		const range = store.snapPointRange;
		const popupHeight = store.stack.popupHeight;
		if (range && popupHeight > 0) {
			const base = store.activeSnapPointOffset ?? range.minOffset;
			// Outside a drag the last drag deltas would re-apply progress to a resting drawer.
			if (swiping && details && Number.isFinite(details.deltaY)) {
				resolved = snapPointOffsetProgress(range, clamp(base + details.deltaY, 0, popupHeight));
			} else if (store.snapPointProgress !== null) {
				resolved = store.snapPointProgress;
			}
		}
		if (!swiping) {
			store.stack.reportSwipeProgress(0);
			this.finishNestedSwipe();
		}
		this.applyProgress(resolved, true, swiping);
	}

	/**
	 * Shows a swipe's progress: on the backdrop and the provider's indent for a top-level open
	 * drawer, and (with `notifyParent`) to the drawer this one is nested in.
	 */
	applyProgress(progress: number, track: boolean, notifyParent: boolean): void {
		const store = this.#store;
		const open = store.dialog.popup.open;
		const active = open && !store.dialog.nestedInDialog && track;
		const swipeProgress = active ? progress : 0;
		const nestedProgress = open && track ? progress : 0;
		if (notifyParent && store.stack.nested) {
			store.stack.reportSwipeProgress(nestedProgress);
			if (nestedProgress <= 0) {
				this.finishNestedSwipe();
			}
		}
		const frontmostHeight = store.stack.frontmostHeight;
		this.#provider?.setVisualState({
			swipeProgress,
			frontmostHeight: swipeProgress > 0 ? frontmostHeight : 0,
		});
		const backdrop = this.#backdrop;
		if (!backdrop) {
			return;
		}
		const show = active && swipeProgress > 0;
		backdrop.style.setProperty(
			DrawerBackdropCssVariables.swipeProgress,
			show ? `${swipeProgress}` : "0",
		);
		if (show && frontmostHeight > 0) {
			backdrop.style.setProperty(DrawerPopupCssVariables.height, `${frontmostHeight}px`);
		} else {
			backdrop.style.removeProperty(DrawerPopupCssVariables.height);
		}
	}

	/** Clears the progress a dismissal leaves behind, on the provider and the backdrop. */
	clearProgress(): void {
		this.#provider?.setVisualState({ swipeProgress: 0, frontmostHeight: 0 });
		const backdrop = this.#backdrop;
		if (backdrop) {
			backdrop.style.setProperty(DrawerBackdropCssVariables.swipeProgress, "0");
			backdrop.style.removeProperty(DrawerPopupCssVariables.height);
		}
	}
}
