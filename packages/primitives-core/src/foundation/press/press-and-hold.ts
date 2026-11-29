import { type PointerType, type Scheduler, Timeout } from "../kernel/index.js";

const DEFAULT_TICK_DELAY = 60;
const DEFAULT_START_DELAY = 400;
const DEFAULT_SCROLL_DISTANCE = 8;
const TOUCH_TIMEOUT = 50;
const MAX_POINTER_MOVES_AFTER_TOUCH = 3;

/**
 * Whether a pointer acts like touch: a finger or a pen. A pen is touch-like so a stylus tap
 * doesn't force the software keyboard open.
 */
export function isTouchLikePointerType(pointerType: PointerType): boolean {
	return pointerType === "touch" || pointerType === "pen";
}

/**
 * Whether a touch press that moved from `(downX, downY)` to `(x, y)` is a scroll rather than a
 * hold: it moved farther than `scrollDistance`. Pure: called on every pointer move.
 */
export function isScrollMove(
	downX: number,
	downY: number,
	x: number,
	y: number,
	scrollDistance: number,
): boolean {
	const dx = downX - x;
	const dy = downY - y;
	return dx * dx + dy * dy > scrollDistance * scrollDistance;
}

/** The listeners a press-and-hold needs from the platform while a hold runs. */
export interface PressAndHoldListeners<E> {
	/**
	 * Calls `release` once when the press ends anywhere (web: the window's `pointerup`). Returns the
	 * function that stops listening.
	 */
	readonly listenForRelease: (release: (event: E) => void) => () => void;
	/** Blocks the context menu a long press opens, until the returned function runs. */
	readonly blockContextMenu: () => () => void;
}

/** What a press-and-hold is given once, when it is built. */
export interface PressAndHoldDeps<E> {
	/** The platform's scheduler, which times the steps. */
	readonly scheduler: Scheduler;
	/** The platform's listeners while a hold runs. */
	readonly listeners: PressAndHoldListeners<E>;
	/** Performs one step; returns `false` to stop the hold (a boundary was reached). */
	readonly tick: (event: E | undefined) => boolean;
	/** Called when the press ends, on every release after a hold started. */
	readonly onStop?: ((event: E) => void) | undefined;
	/** Milliseconds between steps once repeating. @default 60 */
	readonly tickDelay?: number | undefined;
	/** Milliseconds from the first step to the repeating ones. @default 400 */
	readonly startDelay?: number | undefined;
	/** How far (px) a touch may move before it counts as a scroll and cancels. @default 8 */
	readonly scrollDistance?: number | undefined;
}

/** A pointer press, as the platform reports it. */
export interface PointerPress {
	readonly pointerType: PointerType;
	readonly x: number;
	readonly y: number;
}

/**
 * Press-and-hold on a button: a press steps once at once, then, after `startDelay`, every
 * `tickDelay` until the press ends or a step returns `false`. A touch press waits a moment and
 * starts only if it didn't move like a scroll; the click a touch hold synthesizes afterwards is
 * skipped, as is the click that follows a mouse press (the press already stepped). The platform
 * reports pointer and mouse input with the methods below; `E` is its event, only forwarded.
 */
export class PressAndHold<E> {
	readonly #listeners: PressAndHoldListeners<E>;
	readonly #options: PressAndHoldDeps<E>;
	readonly #startTimeout: Timeout;
	readonly #tickTimeout: Timeout;
	readonly #touchCheckTimeout: Timeout;

	#pressed = false;
	#movesAfterTouch = 0;
	#downX = 0;
	#downY = 0;
	#touchingButton = false;
	#ignoreClick = false;
	#pointerType: PointerType | "" = "";
	#unblockContextMenu: () => void = noop;
	#stopListening: () => void = noop;

	constructor(deps: PressAndHoldDeps<E>) {
		this.#listeners = deps.listeners;
		this.#options = deps;
		this.#startTimeout = new Timeout(deps.scheduler);
		this.#tickTimeout = new Timeout(deps.scheduler);
		this.#touchCheckTimeout = new Timeout(deps.scheduler);
	}

	/**
	 * Whether the click that follows a press should be skipped: a mouse click (the press already
	 * stepped; a keyboard click has `detail` 0) or the click a touch hold synthesizes.
	 */
	shouldSkipClick(click: { readonly defaultPrevented: boolean; readonly detail: number }): boolean {
		if (click.defaultPrevented) {
			return true;
		}
		if (isTouchLikePointerType(this.#pointerType)) {
			return this.#ignoreClick;
		}
		return click.detail !== 0;
	}

	touchStart = (): void => {
		this.#touchingButton = true;
	};

	touchEnd = (): void => {
		this.#touchingButton = false;
	};

	/**
	 * A primary pointer press on the button (the caller filters other buttons, prevented events
	 * and disabled buttons). A mouse press starts at once; the caller prevents its default, so the
	 * button doesn't take focus.
	 */
	pointerDown(press: PointerPress, event: E): void {
		this.#pointerType = press.pointerType;
		this.#ignoreClick = false;
		this.#pressed = true;
		this.#downX = press.x;
		this.#downY = press.y;

		if (!isTouchLikePointerType(press.pointerType)) {
			this.#start(event);
			return;
		}
		// A touch press may be the start of a scroll or a pinch-zoom: start only if it settled.
		this.#touchCheckTimeout.start(TOUCH_TIMEOUT, () => {
			const moves = this.#movesAfterTouch;
			this.#movesAfterTouch = 0;
			// Still pressed: a quick tap's release before the check must not start a hold.
			if (this.#pressed && moves < MAX_POINTER_MOVES_AFTER_TOUCH) {
				this.#start(event);
				// The click the browser synthesizes after the hold.
				this.#ignoreClick = true;
			} else {
				// A tap or a scroll: the click performs one step.
				this.#ignoreClick = false;
				this.#stop();
			}
		});
	}

	/** A pointer release on the button. */
	pointerUp = (pointerType: PointerType): void => {
		// A touch press is released even if the hold never started, so the pending check won't
		// start one after a quick tap.
		if (isTouchLikePointerType(pointerType)) {
			this.#pressed = false;
		}
	};

	/** A pointer move over the button. */
	pointerMove = (press: PointerPress): void => {
		if (!isTouchLikePointerType(press.pointerType) || !this.#pressed) {
			return;
		}
		this.#movesAfterTouch += 1;
		const scrollDistance = this.#options.scrollDistance ?? DEFAULT_SCROLL_DISTANCE;
		if (isScrollMove(this.#downX, this.#downY, press.x, press.y, scrollDistance)) {
			this.#stop();
		}
	};

	/** The mouse re-entered the button: a held press resumes. */
	mouseEnter = (event: E): void => {
		if (!this.#pressed || this.#touchingButton || isTouchLikePointerType(this.#pointerType)) {
			return;
		}
		this.#start(event);
	};

	/** The mouse left the button: the hold pauses. */
	mouseLeave = (): void => {
		if (!this.#touchingButton) {
			this.#stop();
		}
	};

	/**
	 * A mouse release on the button: stops the hold even when an ancestor stopped the release
	 * from reaching the platform's global listener.
	 */
	mouseUp = (): void => {
		if (!this.#touchingButton) {
			this.#stop();
		}
	};

	/** The button became disabled: the press is forgotten and the hold stops. */
	cancel = (): void => {
		this.#pressed = false;
		this.#touchingButton = false;
		this.#pointerType = "";
		this.#stop();
	};

	/** The button unmounted. */
	dispose = (): void => {
		this.#stop();
		this.#stopListening();
		this.#stopListening = noop;
	};

	#start(event: E | undefined) {
		this.#stop();
		// The context menu a touch slightly off the button would open.
		this.#unblockContextMenu = this.#listeners.blockContextMenu();
		// The release listener outlives `#stop`, so a hold that stopped at a boundary still reports
		// its release; replacing it keeps a leave/enter cycle from stacking listeners.
		this.#stopListening();
		this.#stopListening = this.#listeners.listenForRelease((releaseEvent) => {
			this.#stopListening = noop;
			this.#pressed = false;
			this.#stop();
			this.#options.onStop?.(releaseEvent);
		});

		if (!this.#options.tick(event)) {
			this.#stop();
			return;
		}
		const tickDelay = this.#options.tickDelay ?? DEFAULT_TICK_DELAY;
		const repeat = () => {
			this.#tickTimeout.start(tickDelay, () => {
				if (this.#options.tick(event)) {
					repeat();
				} else {
					this.#stop();
				}
			});
		};
		this.#startTimeout.start(this.#options.startDelay ?? DEFAULT_START_DELAY, repeat);
	}

	#stop() {
		this.#touchCheckTimeout.clear();
		this.#startTimeout.clear();
		this.#tickTimeout.clear();
		this.#unblockContextMenu();
		this.#unblockContextMenu = noop;
		this.#movesAfterTouch = 0;
	}
}

function noop() {}
