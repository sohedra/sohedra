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
	/** Where focus was before F6 took it to the viewport. */
	readonly prevFocusElement: T["element"] | null;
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
	/** Moves focus back to where it was before F6 took it; returns whether it left the viewport. */
	restoreFocusToPrevElement(): boolean;
	/** A pointer went down in the viewport, before focus moves. */
	viewportPressed(): void;
}

/** What Toast.Viewport's store is given once. */
export interface ToastViewportInteractionDeps<T extends PlatformTypes = PlatformTypes> {
	/** The toasts of the Toast.Provider the viewport renders in. */
	readonly provider: ToastViewportView<T>;
}

/**
 * What the viewport's interactions mean for the stack: hover and keyboard focus expand it and pause
 * its timers, as a blurred window does; a pointer leave waits for exits and touches; F6, Shift+Tab
 * and the focus guards move keyboard focus in and out. The platform calls each intent with the facts
 * only it can read.
 */
export class ToastViewportInteraction<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #provider: ToastViewportView<T>;

	// 2. Owned objects
	readonly #windowFocusTimeout: Timeout;

	// 3. State. Nothing renders it: the pointer left (the stack collapses once nothing holds it),
	// a touch is down.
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

	/**
	 * A pointer went down on the viewport (`touch`: a touch), before focus moves: the provider notes
	 * where focus was, and a touch holds a pointer leave back until it ends.
	 */
	pointerPressed = (touch: boolean): void => {
		this.#provider.viewportPressed();
		if (touch) {
			this.#touchActive = true;
		}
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
		this.#resumeUnlessHeld();
		this.#readyForPointerLeave = false;
	}

	/**
	 * Focus came into the viewport (or a press inside it). Only keyboard focus that is still inside
	 * (`keyboardFocusInside`) expands the stack: a click inside doesn't keep it expanded.
	 */
	focusEntered = (keyboardFocusInside: boolean): void => {
		if (this.#provider.focused) {
			return;
		}
		if (keyboardFocusInside) {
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
		this.#resumeUnlessHeld();
	};

	/**
	 * Focus reached a focus guard. Coming off the viewport itself (`fromViewport`), it moves to the
	 * first toast that can hold focus (not animating out or limited); otherwise it goes back where
	 * it was before the viewport took it.
	 */
	focusGuardEntered = (fromViewport: boolean): void => {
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

	/**
	 * F6 or Shift+Tab on the viewport's element: focus F6 brought in goes back where it was. Returns
	 * whether focus left, so the platform prevents the key; otherwise the key stays the platform's.
	 */
	returnKeyPressed = (): boolean =>
		this.#provider.prevFocusElement !== null && this.#provider.restoreFocusToPrevElement();

	/**
	 * F6 pressed anywhere but in the viewport: keyboard focus moves to the viewport, remembering
	 * where it was. Set before focusing, as the focus may close the toasts; the focus that arrives
	 * expands the stack.
	 */
	focusShortcut = (activeElement: T["element"] | null): void => {
		const viewport = this.#provider.viewport;
		this.#provider.setPrevFocusElement(activeElement);
		if (viewport) {
			this.#provider.platform.focus.focus(viewport, { preventScroll: true, focusVisible: true });
		}
	};

	/** The window lost focus: the timers pause until it comes back. */
	windowBlurred = (): void => {
		this.#windowFocusTimeout.clear();
		this.#provider.setWindowFocused(false);
		this.#provider.pauseTimers();
	};

	/**
	 * The window got focus back. It counts after a task, once the viewport has handled the focus
	 * that came with it, and the timers then resume unless something else holds them.
	 */
	windowFocused = (): void => {
		this.#windowFocusTimeout.start(0, () => {
			this.#provider.setWindowFocused(true);
			this.#resumeUnlessHeld();
		});
	};

	/** Resumes the timers unless hover, keyboard focus or a blurred window still holds them. */
	#resumeUnlessHeld(): void {
		if (!this.#provider.expandedOrOutOfFocus) {
			this.#provider.resumeTimers();
		}
	}

	// 5. Lifetime
	/** The viewport's listeners stopped: a pending window focus update is dropped. */
	disconnect(): void {
		this.#windowFocusTimeout.clear();
	}
}
