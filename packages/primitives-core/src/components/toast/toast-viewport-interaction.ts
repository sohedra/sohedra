import { type Platform, type PlatformTypes, Timeout } from "../../foundation/kernel/index.js";
import type { StoredToast } from "./toast-types.js";

/** What Toast.Viewport's store reads from and asks of the provider's toasts (`ToastProviderStore`). */
export interface ToastViewportView<T extends PlatformTypes = PlatformTypes> {
	/** The platform: its clock and its focus. */
	readonly platform: Platform<T>;
	/** The toasts, newest first. */
	readonly toasts: readonly StoredToast<object, T>[];
	/** Whether keyboard focus is in the viewport. */
	readonly focused: boolean;
	/** Whether the timers wait. */
	readonly expandedOrOutOfFocus: boolean;
	/** The viewport's element. */
	readonly viewport: T["element"] | null;
	/** Pauses every timer. */
	pauseTimers(): void;
	/** Resumes every timer. */
	resumeTimers(): void;
	/** The pointer entered or left the viewport. */
	setHovering(hovering: boolean): void;
	/** Keyboard focus came into or left the viewport. */
	setFocused(focused: boolean): void;
	/** The window gained or lost focus. */
	setWindowFocused(focused: boolean): void;
	/** Where focus was before the viewport took it. */
	setPrevFocusElement(element: T["element"] | null): void;
	/** Moves focus back to where it was before the viewport took it. */
	restoreFocusToPrevElement(): void;
}

/** What Toast.Viewport's store is given once. */
export interface ToastViewportInteractionDeps<T extends PlatformTypes = PlatformTypes> {
	/** The toasts of the Toast.Provider the viewport renders in. */
	readonly provider: ToastViewportView<T>;
}

/**
 * What the viewport's interactions mean for the stack: hover, focus and a blurred window expand it
 * and pause its timers, a pointer leave waits for exits and touches, F6 and the focus guards move
 * keyboard focus in and out. The platform calls each intent with the facts only it can read.
 */
export class ToastViewportInteraction<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #provider: ToastViewportView<T>;

	// 2. Owned objects
	readonly #windowFocusTimeout: Timeout;

	// 3. State. Nothing renders it: a guard just moved focus (the focus that follows isn't
	// the user's), the pointer left (the stack collapses once nothing holds it), a touch is down.
	#handlingFocusGuard = false;
	#readyForPointerLeave = false;
	#touchActive = false;

	/** Pure: reads nothing until an intent runs. */
	constructor(deps: ToastViewportInteractionDeps<T>) {
		this.#provider = deps.provider;
		this.#windowFocusTimeout = new Timeout(deps.provider.platform.scheduler);
	}

	// 4. Intents

	/** The pointer entered or moved over the viewport: the stack expands and its timers pause. */
	pointerEntered = (): void => {
		this.#provider.pauseTimers();
		this.#provider.setHovering(true);
		this.#readyForPointerLeave = false;
	};

	/** The pointer left the viewport: the stack collapses now, or once nothing holds it open. */
	pointerLeft = (): void => {
		this.#readyForPointerLeave = true;
		this.#flushPointerLeave();
	};

	/** A touch went down on the viewport. */
	touchStarted = (): void => {
		this.#touchActive = true;
	};

	/** A touch on the viewport ended: a pointer leave it held back applies. */
	touchEnded = (): void => {
		this.#touchActive = false;
		this.#flushPointerLeave();
	};

	/** Whether some toast is animating out changed: a pointer leave it held back applies. */
	endingToastsChanged = (): void => {
		this.#flushPointerLeave();
	};

	/** Applies a pointer leave once no toast is animating out and no touch is down. */
	#flushPointerLeave(): void {
		const ending = this.#provider.toasts.some((toast) => toast.transitionStatus === "ending");
		if (ending || this.#touchActive || !this.#readyForPointerLeave) {
			return;
		}
		this.#provider.setHovering(false);
		if (!this.#provider.expandedOrOutOfFocus) {
			this.#provider.resumeTimers();
		}
		this.#readyForPointerLeave = false;
	}

	/**
	 * Focus came into the viewport (or a press inside it). Only keyboard focus (`visible`) expands
	 * the stack: a click inside doesn't keep it expanded. Focus a guard moved is skipped.
	 */
	focusEntered = (visible: boolean): void => {
		if (this.#handlingFocusGuard) {
			this.#handlingFocusGuard = false;
			return;
		}
		if (this.#provider.focused) {
			return;
		}
		if (visible) {
			this.#provider.setFocused(true);
			this.#provider.pauseTimers();
		}
	};

	/** Focus left an element in the viewport; `inside`: for another element in it. */
	focusLeft = (inside: boolean): void => {
		if (!this.#provider.focused || inside) {
			return;
		}
		this.#provider.setFocused(false);
		if (!this.#provider.expandedOrOutOfFocus) {
			this.#provider.resumeTimers();
		}
	};

	/**
	 * Focus reached a focus guard. Coming off the viewport itself (`fromViewport`), it moves to the
	 * first toast that can hold focus (not animating out or limited); otherwise it goes back where
	 * it was before the viewport took it.
	 */
	focusGuardEntered = (fromViewport: boolean): void => {
		this.#handlingFocusGuard = true;
		const first = fromViewport
			? this.#provider.toasts.find((toast) => toast.transitionStatus !== "ending" && !toast.limited)
			: undefined;
		if (!first) {
			this.#provider.restoreFocusToPrevElement();
			return;
		}
		const element = first.ref?.current;
		if (element) {
			this.#provider.platform.focus.focus(element);
		}
	};

	/** Shift+Tab on the viewport itself goes back where focus was (its blur resumes the timers). */
	backwardTabFromViewport = (): void => {
		this.#provider.restoreFocusToPrevElement();
	};

	/**
	 * F6 from outside the viewport: keyboard focus moves to the viewport, remembering where it was,
	 * and the stack expands with its timers paused.
	 */
	focusShortcut = (activeElement: T["element"] | null): void => {
		const viewport = this.#provider.viewport;
		this.#provider.setPrevFocusElement(activeElement);
		if (viewport) {
			this.#provider.platform.focus.focus(viewport, { preventScroll: true });
		}
		this.#provider.pauseTimers();
		this.#provider.setFocused(true);
	};

	/** The window lost focus: the timers pause until it comes back. */
	windowBlurred = (): void => {
		this.#provider.setWindowFocused(false);
		this.#provider.pauseTimers();
	};

	/**
	 * The window got focus back. The timers resume unless keyboard focus came back inside the
	 * viewport (`keyboardFocusInViewport`); the window counts as focused after the viewport's own
	 * focus handling.
	 */
	windowFocused = (keyboardFocusInViewport: boolean): void => {
		if (!keyboardFocusInViewport) {
			this.#provider.resumeTimers();
		}
		this.#windowFocusTimeout.start(0, () => this.#provider.setWindowFocused(true));
	};

	// 5. Lifetime
	/** The viewport's listeners stopped: a pending window focus update is dropped. */
	disconnect(): void {
		this.#windowFocusTimeout.clear();
	}
}
