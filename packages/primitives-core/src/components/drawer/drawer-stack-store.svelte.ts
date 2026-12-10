import { untrack } from "svelte";

import { FrameChannel, finiteOrZero } from "../../foundation/gesture/index.js";
import { RegisteredViews, watch } from "../../foundation/kernel/index.js";
import type { TransitionStatus } from "../../foundation/presence/index.js";

/** What the stack reads from its drawer's dialog. */
export interface DrawerDialogView {
	readonly open: boolean;
	readonly transitionStatus: TransitionStatus;
}

/** What a drawer's stack reads of a drawer nested in it. */
export interface DrawerNestedView {
	/** Whether the nested drawer is present: open, or closing. */
	present(): boolean;
	/** The nested stack's frontmost height (px) while the nested drawer is open; 0 when closed. */
	frontmostHeight(): number;
	/** Whether the nested drawer, or one nested in it, is being swiped. */
	swiping(): boolean;
}

/** What a drawer's stack is given once. */
export interface DrawerStackStoreDeps {
	/** The stack of the drawer this one is nested in, or `null`. */
	readonly parent: DrawerStackStore | null;
	/** This drawer's dialog, whose open state and transition it reports to the parent. */
	readonly dialog: DrawerDialogView;
}

/**
 * A drawer's place in a stack of nested drawers: its popup's measured height, the frontmost open
 * drawer's height, whether a nested drawer is present or being swiped, and a nested swipe's
 * progress (a frame channel). A nested drawer registers its view with the stack of the drawer it
 * is rendered in, and passes its swipe progress further up.
 */
export class DrawerStackStore {
	// 1. Inputs
	readonly #parent: DrawerStackStore | null;
	readonly #dialog: DrawerDialogView;

	// 2. Owned objects
	/** A nested drawer's swipe progress, written every frame of its swipe. */
	readonly nestedSwipeProgress = new FrameChannel(0);
	// The drawers nested in this one, which register their views.
	readonly #nested = new RegisteredViews<DrawerNestedView>();

	// 3. State
	#popupHeight = $state(0);
	// The last height this drawer's own popup measured (px), kept once it unmounts.
	#ownHeight = $state(0);
	// Whether this drawer's own swipe counts as a nested swipe for the drawer it is in.
	#swiping = $state(false);
	// The nested drawers in the order they last opened, the most recent last.
	#openings: readonly DrawerNestedView[] = $state.raw([]);
	// The frontmost height the most recently opened open nested drawer reports (0 while none is
	// open); one that never reported an opening ranks below, the first registered first.
	readonly #nestedFrontmostHeight: number = $derived.by(() => {
		let frontmost = 0;
		let rank = -2;
		for (const view of this.#nested.all) {
			const height = view.frontmostHeight();
			const opened = this.#openings.indexOf(view);
			if (height > 0 && opened > rank) {
				frontmost = height;
				rank = opened;
			}
		}
		return frontmost;
	});
	/** The height (px) of the frontmost open drawer in this drawer's stack. */
	readonly frontmostHeight: number = $derived.by(() =>
		this.#nestedFrontmostHeight > 0 ? this.#nestedFrontmostHeight : this.#ownHeight,
	);
	/** Whether a nested drawer is mounted (including while it is closing). */
	readonly hasNestedDrawer: boolean = $derived.by(() =>
		this.#nested.all.some((view) => view.present()),
	);
	/** Whether a nested drawer is being swiped. */
	readonly nestedSwiping: boolean = $derived.by(() =>
		this.#nested.all.some((view) => view.swiping()),
	);

	constructor(deps: DrawerStackStoreDeps) {
		this.#parent = deps.parent;
		this.#dialog = deps.dialog;
	}

	/** Whether this drawer is nested in another drawer. */
	get nested(): boolean {
		return this.#parent !== null;
	}

	/** The popup's measured height (px), kept while a nested drawer is open. */
	get popupHeight(): number {
		return this.#popupHeight;
	}

	// 4. Intents
	/**
	 * The popup reports its layout height. While it is still stretched beyond its last height to
	 * the frontmost drawer's, or a nested drawer is open, the last height stays.
	 */
	measurePopup = (offsetHeight: number): void => {
		const last = this.#popupHeight;
		if (last > 0 && this.frontmostHeight > last && offsetHeight > last) {
			return;
		}
		if (last > 0 && this.hasNestedDrawer) {
			this.#setPopupHeight(last);
			return;
		}
		if (offsetHeight !== last) {
			this.#setPopupHeight(offsetHeight);
		}
	};

	/** The popup unmounted: no height until it is measured again. */
	clearPopupHeight = (): void => {
		this.#popupHeight = 0;
	};

	#setPopupHeight(height: number): void {
		this.#popupHeight = height;
		if (height > 0) {
			this.#ownHeight = height;
		}
	}

	/** A drawer nested in this one registers its view; returns its release. */
	registerNested = (view: DrawerNestedView): (() => void) => this.#nested.register(view);

	// A nested drawer opened: it is now the most recent.
	#nestedOpened(view: DrawerNestedView): void {
		this.#openings = [...this.#forgetOpening(view), view];
	}

	#forgetOpening(view: DrawerNestedView): readonly DrawerNestedView[] {
		return this.#openings.filter((opened) => opened !== view);
	}

	/** A nested drawer's swipe moved: its progress, passed on up the stack. */
	moveNestedSwipe = (progress: number): void => {
		this.nestedSwipeProgress.set(finiteOrZero(progress));
		this.#parent?.moveNestedSwipe(progress);
	};

	/** This drawer's swipe starts or stops counting as a nested swipe for the drawer it is in. */
	reportSwiping = (swiping: boolean): void => {
		this.#swiping = swiping;
	};

	/** This drawer's swipe progress, for the drawer it is in. */
	reportSwipeProgress = (progress: number): void => {
		this.#parent?.moveNestedSwipe(progress);
	};

	// 5. Lifetime
	/**
	 * Registers with the drawer this one is nested in: whether it is present, its frontmost height
	 * while open and whether it is swiped. Leaves no swipe progress there once it closes or goes.
	 * Call once during the Root's init.
	 */
	connect(): void {
		const parent = this.#parent;
		const dialog = this.#dialog;
		if (!parent) {
			return;
		}
		const view: DrawerNestedView = {
			present: () => dialog.open || dialog.transitionStatus === "ending",
			frontmostHeight: () => (dialog.open ? this.frontmostHeight : 0),
			swiping: () => this.#swiping || this.nestedSwiping,
		};
		// The drawer this one is nested in reads it while it is connected; none of its swipe
		// progress stays there once it goes.
		$effect(() => {
			const release = untrack(() => parent.registerNested(view));
			return () => {
				release();
				parent.#openings = parent.#forgetOpening(view);
				parent.moveNestedSwipe(0);
			};
		});
		// Opening puts it above the drawers nested beside it; closing or opening again leaves no
		// swipe progress on the drawer it is nested in.
		watch(
			() => dialog.open,
			(open, previous) => {
				if (open) {
					parent.#nestedOpened(view);
				}
				if (!open || previous === false) {
					parent.moveNestedSwipe(0);
				}
			},
		);
	}
}
