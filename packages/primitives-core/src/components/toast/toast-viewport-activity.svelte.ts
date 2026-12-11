import {
	type FocusService,
	type PlatformTypes,
	Timeout,
	watch,
} from "../../foundation/kernel/index.js";
import type { ToastViewportView, ViewportActivityDeps } from "./toast-types.js";

/**
 * What the viewport's interactions mean for the stack: hover and keyboard focus expand it and pause
 * its timers, as a blurred window does; a pointer leave waits for exits and touches; F6, Shift+Tab
 * and the focus guards move keyboard focus in and out. The platform calls each intent with the facts
 * only it can read.
 */
export class ViewportActivity<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #provider: ToastViewportView<T>;
	readonly #focus: FocusService<T>;

	// 2. Owned objects
	readonly #windowFocusTimeout: Timeout;

	// 3. State. Nothing renders it: the pointer left (the stack collapses once nothing holds it),
	// a touch is down.
	#readyForPointerLeave = false;
	#touchActive = false;

	/** Pure: reads nothing until an intent runs. */
	constructor(deps: ViewportActivityDeps<T>) {
		this.#provider = deps.provider;
		this.#focus = deps.platform.focus;
		this.#windowFocusTimeout = new Timeout(deps.platform.scheduler);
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
			this.#focus.focus(element);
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
			this.#focus.focus(viewport, { preventScroll: true, focusVisible: true });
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
	/** Follows the window's focus from the platform's focus record. Called once by the viewport. */
	connect(): void {
		if (!this.#focus.record.appFocused) {
			this.windowBlurred();
		}
		// A toast added while the window is in the background waits for it to come back.
		watch(
			() => this.#focus.record.appFocused,
			(focused) => (focused ? this.windowFocused() : this.windowBlurred()),
			{ lazy: true },
		);
		// A pending window focus update never outlives the viewport.
		$effect(() => () => this.#windowFocusTimeout.clear());
	}
}
