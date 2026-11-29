import { untrack } from "svelte";

import { FrameChannel, finiteOrZero } from "../../foundation/gesture/index.js";
import type { TransitionStatus } from "../../foundation/presence/index.js";

/** What the stack reads from its drawer's dialog. */
export interface DrawerDialogView {
	readonly open: boolean;
	readonly transitionStatus: TransitionStatus;
}

/**
 * A drawer's place in a stack of nested drawers: its popup's measured height, the frontmost open
 * drawer's height, whether a nested drawer is present or being swiped, and a nested swipe's
 * progress (a frame channel). A nested drawer reports to the stack of the drawer it is rendered
 * in, which passes swiping and progress further up.
 */
export class DrawerStackStore {
	// 1. Inputs
	readonly #parent: DrawerStackStore | null;

	// 2. Owned objects
	/** A nested drawer's swipe progress, written every frame of its swipe. */
	readonly nestedSwipeProgress = new FrameChannel(0);

	// 3. Public state
	#popupHeight = $state(0);
	#frontmostHeight = $state(0);
	#hasNestedDrawer = $state(false);
	#nestedSwiping = $state(false);
	// Whether a nested drawer reports a frontmost height: bookkeeping nothing renders.
	#nestedDrawerOpen = false;

	constructor(parent: DrawerStackStore | null) {
		this.#parent = parent;
	}

	/** Whether this drawer is nested in another drawer. */
	get nested(): boolean {
		return this.#parent !== null;
	}

	/** The popup's measured height (px), kept while a nested drawer is open. */
	get popupHeight(): number {
		return this.#popupHeight;
	}

	/** The height (px) of the frontmost open drawer in this drawer's stack. */
	get frontmostHeight(): number {
		return this.#frontmostHeight;
	}

	/** Whether a nested drawer is mounted (including while it is closing). */
	get hasNestedDrawer(): boolean {
		return this.#hasNestedDrawer;
	}

	/** Whether a nested drawer is being swiped. */
	get nestedSwiping(): boolean {
		return this.#nestedSwiping;
	}

	// 4. Intents
	/**
	 * The popup reports its layout height. While it is still stretched beyond its last height to
	 * the frontmost drawer's, or a nested drawer is open, the last height stays.
	 */
	measurePopup(offsetHeight: number): void {
		untrack(() => {
			const last = this.#popupHeight;
			if (last > 0 && this.#frontmostHeight > last && offsetHeight > last) {
				return;
			}
			if (last > 0 && this.#hasNestedDrawer) {
				this.#setPopupHeight(last);
				return;
			}
			if (offsetHeight !== last) {
				this.#setPopupHeight(offsetHeight);
			}
		});
	}

	/** The popup unmounted: no height until it is measured again. */
	clearPopupHeight(): void {
		this.#popupHeight = 0;
	}

	#setPopupHeight(height: number): void {
		this.#popupHeight = height;
		if (!this.#nestedDrawerOpen && height > 0) {
			this.#frontmostHeight = height;
		}
	}

	/** A nested drawer reports its stack's frontmost height (0 when it closes). */
	onNestedFrontmostHeightChange(height: number): void {
		untrack(() => {
			if (height > 0) {
				this.#nestedDrawerOpen = true;
				this.#frontmostHeight = height;
				return;
			}
			this.#nestedDrawerOpen = false;
			if (this.#popupHeight > 0) {
				this.#frontmostHeight = this.#popupHeight;
			}
		});
	}

	/** A nested drawer reports whether it is present (open or closing). */
	onNestedDrawerPresenceChange(present: boolean): void {
		this.#hasNestedDrawer = present;
	}

	/** A nested drawer reports whether it is being swiped; passed on up the stack. */
	onNestedSwipingChange(swiping: boolean): void {
		this.#nestedSwiping = swiping;
		this.#parent?.onNestedSwipingChange(swiping);
	}

	/** A nested drawer reports its swipe progress; passed on up the stack. */
	onNestedSwipeProgressChange(progress: number): void {
		this.nestedSwipeProgress.set(finiteOrZero(progress));
		this.#parent?.onNestedSwipeProgressChange(progress);
	}

	/** This drawer's swipe starts or stops counting as a nested swipe for the drawer it is in. */
	reportSwiping(swiping: boolean): void {
		this.#parent?.onNestedSwipingChange(swiping);
	}

	/** This drawer's swipe progress, for the drawer it is in. */
	reportSwipeProgress(progress: number): void {
		this.#parent?.onNestedSwipeProgressChange(progress);
	}

	// 5. Lifetime
	/**
	 * Reports to the drawer this one is nested in: its frontmost height while open, whether it is
	 * present, and no swipe progress once closed. Call once during the Root's init.
	 */
	connect(dialog: DrawerDialogView): void {
		const parent = this.#parent;
		if (!parent) {
			return;
		}
		// While open, the drawer this one is nested in knows this stack's frontmost height.
		$effect(() => {
			if (!dialog.open) {
				return;
			}
			parent.onNestedFrontmostHeightChange(this.#frontmostHeight);
			return () => parent.onNestedFrontmostHeightChange(0);
		});
		// The drawer this one is nested in knows whether this one is present (open or closing).
		$effect(() => {
			parent.onNestedDrawerPresenceChange(dialog.open || dialog.transitionStatus === "ending");
			return () => parent.onNestedDrawerPresenceChange(false);
		});
		// A closed or removed drawer leaves no swipe progress on the drawer it is nested in.
		$effect(() => {
			if (!dialog.open) {
				parent.onNestedSwipeProgressChange(0);
			}
			return () => parent.onNestedSwipeProgressChange(0);
		});
	}
}
