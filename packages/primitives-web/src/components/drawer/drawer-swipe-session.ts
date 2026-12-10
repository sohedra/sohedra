import {
	advanceSwipeSession,
	anchorSwipeSession,
	beginSwipeSession,
	idleSwipeSession,
	snapBackSwipeSession,
	type SwipeAdvance,
	type SwipeDirection,
	type SwipeProgressDetails,
	type SwipeReleaseVelocity,
	type SwipeSession,
	swipeSessionDetails,
	swipeSessionDismissDirection,
	swipeSessionProgress,
	swipeSessionReleaseVelocity,
	type SwipeTrack,
	type SwipeTransform,
	takeSwipeProgress,
} from "@sohedra/primitives-core/foundation/gesture";
import type { Point } from "@sohedra/primitives-core/foundation/kernel";

/** A swipe's progress details: the drag and the direction it set out in. */
export type DrawerSwipeProgressDetails = SwipeProgressDetails;

/** A released swipe. */
export interface DrawerSwipeRelease extends SwipeReleaseVelocity {
	readonly event: PointerEvent | TouchEvent;
	readonly direction: SwipeDirection | undefined;
	readonly deltaX: number;
	readonly deltaY: number;
}

/** What a drawer's swipe reads, as `useDrawerSwipe`'s options. */
export interface DrawerSwipeOptions {
	/** Whether a press may start a swipe now. */
	readonly enabled: boolean;
	/** The directions the swipe moves in; the first one dismisses. */
	readonly directions: readonly SwipeDirection[];
	/** The element the swipe moves and measures. */
	readonly element: HTMLElement | null;
	/** The CSS variables the drag's movement is written to, per axis. */
	readonly movementCssVars: { readonly x: string; readonly y: string };
	/** The dismiss line (px), or a function of the element and direction. @default 40 */
	readonly swipeThreshold?:
		| number
		| ((element: HTMLElement, direction: SwipeDirection) => number)
		| undefined;
	/** Whether a swipe may start at `position` (asked on the press and on later moves). */
	readonly canStart?:
		| ((position: Point, nativeEvent: PointerEvent | TouchEvent) => boolean)
		| undefined;
	/** Whether a press inside a scroll container doesn't start a swipe. @default false */
	readonly ignoreScrollableAncestors?: boolean | undefined;
	/** Whether touches ignore interactive elements too. @default true */
	readonly ignoreSelectorWhenTouch?: boolean | undefined;
	/** Whether the element follows the drag. @default true */
	readonly trackDrag?: boolean | undefined;
	/**
	 * Whether a touch over a gesture along the other axis (a cross-axis scroller) waits for the
	 * swipe's axis to win it. Off for a part that decides its touch moves itself and feeds them
	 * through `moveNative`. @default true
	 */
	readonly arbitrateTouches?: boolean | undefined;
	/** Called when a press starts a swipe. */
	readonly onSwipeStart?: ((event: PointerEvent | TouchEvent) => void) | undefined;
	/** Called on every move with how far the swipe has gone towards dismissing, from 0 to 1. */
	readonly onProgress?:
		| ((progress: number, details: DrawerSwipeProgressDetails | undefined) => void)
		| undefined;
	/** Called when a press ends without a swipe. */
	readonly onCancel?: ((event: PointerEvent | TouchEvent) => void) | undefined;
	/** Called when a swipe starts or ends running. */
	readonly onSwipingChange?: ((swiping: boolean) => void) | undefined;
	/** Decides a release: `true` dismisses, `false` snaps back, nothing leaves it to the threshold. */
	readonly onRelease?: ((release: DrawerSwipeRelease) => boolean | void) | undefined;
	/** Called when a release dismisses, with the direction it dismissed in. */
	readonly onDismiss?:
		| ((event: PointerEvent | TouchEvent, direction: SwipeDirection) => void)
		| undefined;
}

export type { SwipeAdvance };

/**
 * One drawer swipe from its press to its release: the core swipe record (its track, velocity
 * samples, size, dismiss line and last progress report) plus what only the web keeps (the pending
 * press, the last move, the scroll flag). Bookkeeping only: it runs no reactive code.
 */
export class DrawerSwipeSession {
	#core: SwipeSession = idleSwipeSession(40);
	/** Where the pointer was on the last move. */
	lastMove: Point | null = null;
	/** Whether a press waits for `canStart` or a scroll edge to start the swipe, and where. */
	pending = false;
	pendingStart: Point | null = null;
	/** Whether the swipe started from scrolling content at its edge (its moves aren't scroll). */
	fromScrollable = false;

	get track(): SwipeTrack | null {
		return this.#core.track;
	}

	get threshold(): number {
		return this.#core.threshold;
	}

	/** Starts a gesture at `position` on an element resting at `transform`. */
	begin(position: Point, transform: SwipeTransform, timeStamp: number, threshold: number): void {
		this.#core = beginSwipeSession(this.#core, position, transform, timeStamp, threshold);
	}

	/** A pending start started (or was dropped). */
	clearPending(): void {
		this.pending = false;
		this.pendingStart = null;
	}

	/** No start pending and no move tracked. */
	resetPending(): void {
		this.clearPending();
		this.fromScrollable = false;
		this.lastMove = null;
	}

	/** Sets the dismiss line from a threshold function of the element and direction. */
	resolveThreshold(
		option: DrawerSwipeOptions["swipeThreshold"],
		element: HTMLElement | null,
		direction: SwipeDirection | undefined,
	): void {
		if (direction && element && typeof option === "function") {
			this.#core = { ...this.#core, threshold: Math.max(0, option(element, direction)) };
		}
	}

	dismissDirection(
		decision: boolean | void,
		directions: readonly SwipeDirection[],
		primary: SwipeDirection | undefined,
	): SwipeDirection | undefined {
		return swipeSessionDismissDirection(this.#core, decision, directions, primary);
	}

	/** Records the swiped element's size (progress is a fraction of it). */
	measure(width: number, height: number): void {
		this.#core = { ...this.#core, size: { width, height } };
	}

	anchor(start: Point): void {
		this.#core = anchorSwipeSession(this.#core, start);
	}

	advance(
		position: Point,
		movement: Point,
		directions: readonly SwipeDirection[],
		timeStamp: number,
		trackDrag: boolean,
	): SwipeAdvance {
		const advance = advanceSwipeSession(
			this.#core,
			position,
			movement,
			directions,
			timeStamp,
			trackDrag,
		);
		this.#core = advance.session;
		return advance;
	}

	progressTowards(direction: SwipeDirection | undefined): number {
		return swipeSessionProgress(this.#core, direction);
	}

	details(): DrawerSwipeProgressDetails {
		return swipeSessionDetails(this.#core);
	}

	releaseVelocity(timeStamp: number): SwipeReleaseVelocity {
		return swipeSessionReleaseVelocity(this.#core, timeStamp);
	}

	snapBack(clearDirection: boolean): void {
		this.#core = snapBackSwipeSession(this.#core, clearDirection);
	}

	/** The clamped value to report, or `null` when neither the value nor the details changed. */
	takeProgress(next: number, details: DrawerSwipeProgressDetails | undefined): number | null {
		const taken = takeSwipeProgress(this.#core, next, details);
		this.#core = taken.session;
		return taken.report;
	}

	/** Back to no gesture. */
	reset(threshold: number): void {
		// The last progress reported stays, so the next report is judged against it.
		this.#core = { ...idleSwipeSession(threshold), progress: this.#core.progress };
	}
}
