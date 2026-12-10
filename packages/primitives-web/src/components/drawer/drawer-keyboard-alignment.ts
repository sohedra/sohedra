import { clamp } from "@sohedra/primitives-core/foundation/number";
import { on } from "svelte/events";

import {
	webScheduler,
	activeElement,
	contains,
	getTarget,
	userAgent,
} from "../../foundation/kernel/index.js";
import { DrawerViewportCssVariables } from "./drawer-attributes.js";
import { KEYBOARD_VISIBILITY_MARGIN, KeyboardScrollSlack } from "./drawer-keyboard-scroll-slack.js";
import { type KeyboardVisualViewport, KeyboardViewportReader } from "./drawer-keyboard-viewport.js";

export type { KeyboardVisualViewport } from "./drawer-keyboard-viewport.js";
import {
	findKeyboardScrollTarget,
	overrideGeometryDuringFocus,
	resolveKeyboardInputTarget,
} from "./drawer-keyboard-input.js";

const KEYBOARD_REALIGN_INTERVAL = 150;
const KEYBOARD_REALIGN_MAX_PASSES = 4;
const KEYBOARD_SETTLE_FRAME_LIMIT = 60;
/** Frames an issued scroll may stand still before it counts as canceled, on Android. */
const KEYBOARD_SCROLL_STALL_FRAMES = 3;
/** How many times a canceled scroll is issued again, on Android. */
const KEYBOARD_SCROLL_MAX_REISSUES = 3;

/** What the alignment and the tap path share. */
export interface KeyboardSession {
	/** The keyboard field that has focus inside the drawer. */
	focusedTarget: HTMLElement | null;
	/** Whether the tap path is moving focus itself (its blur is not a real focus change). */
	programmaticFocus: boolean;
	/** The keyboard's visible band, while the alignment is connected. */
	getKeyboardViewport: (() => KeyboardVisualViewport | null) | null;
}

export interface KeyboardAlignmentOptions {
	/** The drawer's `modal`: a modal drawer keeps the page from scrolling under the keyboard. */
	readonly modal: boolean | "trap-focus";
	/** Whether a drawer nested in this one is open, which aligns its own field instead. */
	readonly nestedDrawerOpen: boolean;
}

/**
 * Keeps the focused field of an open drawer above the software keyboard: measures the keyboard
 * from the visual viewport, writes `--drawer-keyboard-inset` on the Viewport, adds scroll slack
 * to the field's scroll container and scrolls the field into the visible band once layout
 * settles, and pins the page a modal drawer locked. Returns the cleanup.
 */
export function connectKeyboardAlignment(
	root: HTMLElement,
	session: KeyboardSession,
	options: KeyboardAlignmentOptions,
): () => void {
	const doc = root.ownerDocument;
	const win = doc.defaultView ?? window;
	const visualViewport = win.visualViewport;

	let scrollElement: HTMLElement | null = null;
	let scrollDestination = 0;
	let scrollChecks = 0;
	let scrollObserved = -1;
	let scrollStalledFrames = 0;
	let scrollReissues = 0;
	const slack = new KeyboardScrollSlack();
	let cancelFrame: (() => void) | null = null;
	let cancelRealign: (() => void) | null = null;
	let restorePreempted: (() => void) | null = null;

	const reader = new KeyboardViewportReader(win);
	const getKeyboardViewport = () => reader.read();
	session.getKeyboardViewport = getKeyboardViewport;

	const setInset = (inset: number) =>
		root.style.setProperty(
			DrawerViewportCssVariables.keyboardInset,
			`${Math.max(0, Math.ceil(inset))}px`,
		);

	// While a modal drawer is open, a window scroll during keyboard use is WebKit's reveal: undo it.
	const baseScrollX = win.scrollX;
	const baseScrollY = win.scrollY;
	const restoreWindowScroll = (): boolean => {
		if (
			options.modal !== true ||
			options.nestedDrawerOpen ||
			!session.focusedTarget ||
			(win.scrollX === baseScrollX && win.scrollY === baseScrollY) ||
			getKeyboardViewport() == null
		) {
			return false;
		}
		win.scrollTo({ left: baseScrollX, top: baseScrollY, behavior: "instant" });
		return true;
	};

	const consumePreempted = () => {
		restorePreempted?.();
		restorePreempted = null;
	};

	const align = () => {
		// A pass called directly replaces the one a frame was going to run.
		cancelFrame?.();
		cancelFrame = null;
		consumePreempted();
		const target = session.focusedTarget;
		if (options.nestedDrawerOpen || !target || !contains(root, target)) {
			setInset(0);
			slack.restore();
			return;
		}
		restoreWindowScroll();
		const keyboard = getKeyboardViewport();
		if (!keyboard) {
			setInset(0);
			slack.restore();
			return;
		}
		setInset(Math.max(0, win.innerHeight - keyboard.bottom));
		const scrollTarget = findKeyboardScrollTarget(target, root);
		if (!scrollTarget) {
			slack.restore();
			return;
		}
		const scrollRect = scrollTarget.getBoundingClientRect();
		const clippedTop = Math.max(scrollRect.top, keyboard.top);
		const clippedBottom = Math.min(scrollRect.bottom, keyboard.bottom);
		// A sub-pixel overlap is rounding, not the keyboard covering anything.
		const overlap = scrollRect.bottom - keyboard.bottom;
		slack.set(scrollTarget, overlap > 1 ? overlap : 0);
		const maxScrollTop = Math.max(0, scrollTarget.scrollHeight - scrollTarget.clientHeight);
		if (maxScrollTop <= 0) {
			return;
		}
		const visibleTop = clippedTop + KEYBOARD_VISIBILITY_MARGIN;
		const visibleBottom = clippedBottom - KEYBOARD_VISIBILITY_MARGIN;
		if (visibleBottom <= visibleTop) {
			return;
		}
		// Android scroll views reveal a covered field by the least distance and leave a visible one
		// in place; centering there scrolls again on every focus move and suggestion strip.
		const android = userAgent.os.android;
		const targetRect = target.getBoundingClientRect();
		const offset = android
			? revealOffset(targetRect, clippedTop, clippedBottom)
			: (targetRect.top + targetRect.bottom - visibleTop - visibleBottom) / 2;
		const destination = Math.round(clamp(scrollTarget.scrollTop + offset, 0, maxScrollTop));
		if (android && Math.abs(scrollTarget.scrollTop - destination) <= 1) {
			scrollElement = null;
			return;
		}
		const settled =
			scrollElement === scrollTarget &&
			!keyboard.resizing &&
			Math.abs(scrollDestination - destination) <= 1;
		if (!settled) {
			// Scroll once the destination holds across two checks (layout may still be moving).
			const checks = scrollElement === scrollTarget ? scrollChecks + 1 : 1;
			scrollElement = scrollTarget;
			scrollDestination = destination;
			scrollChecks = checks;
			scrollObserved = -1;
			scrollReissues = 0;
			if (checks <= KEYBOARD_SETTLE_FRAME_LIMIT) {
				schedule();
				return;
			}
		} else if (scrollObserved >= 0) {
			// A scroll is out: leave it while it arrives or progresses; re-issue only once it stalls.
			const current = scrollTarget.scrollTop;
			if (!android) {
				if (Math.abs(current - destination) <= 1) {
					return;
				}
				if (current !== scrollObserved) {
					scrollObserved = current;
					return;
				}
			} else {
				// Chrome cancels it for its own reveal of the focused field: watch it every frame.
				if (current !== scrollObserved) {
					scrollObserved = current;
					scrollStalledFrames = 0;
					schedule();
					return;
				}
				scrollStalledFrames += 1;
				if (scrollStalledFrames < KEYBOARD_SCROLL_STALL_FRAMES) {
					schedule();
					return;
				}
				if (scrollReissues >= KEYBOARD_SCROLL_MAX_REISSUES) {
					return;
				}
				scrollReissues += 1;
			}
		}
		scrollElement = scrollTarget;
		scrollDestination = destination;
		scrollChecks = 0;
		scrollObserved = scrollTarget.scrollTop;
		scrollStalledFrames = 0;
		const reduced = win.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
		scrollTarget.scrollTo({ top: destination, behavior: reduced ? "auto" : "smooth" });
		if (android) {
			schedule();
		}
	};

	function schedule() {
		cancelFrame?.();
		cancelFrame = webScheduler.frame(align);
	}

	// With the keyboard up, focus moves bring no viewport events: re-align a few times.
	const scheduleRealign = () => {
		let remaining = KEYBOARD_REALIGN_MAX_PASSES;
		const realign = () => {
			align();
			remaining -= 1;
			cancelRealign =
				remaining > 0 ? webScheduler.timeout(realign, KEYBOARD_REALIGN_INTERVAL) : null;
		};
		cancelRealign?.();
		cancelRealign = webScheduler.timeout(realign, KEYBOARD_REALIGN_INTERVAL);
	};

	const release = () => {
		session.focusedTarget = null;
		reader.forget();
		cancelRealign?.();
		cancelRealign = null;
		schedule();
	};

	const capture = (eventTarget: EventTarget | null): boolean => {
		if (options.nestedDrawerOpen) {
			return false;
		}
		const target = resolveKeyboardInputTarget(eventTarget);
		if (!target || !contains(root, target)) {
			return false;
		}
		if (session.focusedTarget !== target) {
			scrollElement = null;
		}
		session.focusedTarget = target;
		return true;
	};

	const onViewportUpdate = () => {
		if (session.focusedTarget || capture(activeElement(doc))) {
			schedule();
		}
	};

	const cleanups = [
		on(
			doc,
			"focus",
			(event: FocusEvent) => {
				const target = session.focusedTarget;
				// iOS dispatches focus before recording the focus options: keep `preventScroll`.
				if (restorePreempted && target && target === getTarget(event)) {
					target.focus({ preventScroll: true });
				}
			},
			{ capture: true },
		),
		on(
			doc,
			"focusin",
			(event: FocusEvent) => {
				session.programmaticFocus = false;
				consumePreempted();
				if (!capture(getTarget(event))) {
					release();
					return;
				}
				if (getKeyboardViewport() != null) {
					scheduleRealign();
				}
				schedule();
			},
			{ capture: true },
		),
		on(
			doc,
			"focusout",
			(event: FocusEvent) => {
				if (session.programmaticFocus) {
					return;
				}
				if (capture(event.relatedTarget)) {
					const target = session.focusedTarget;
					const keyboard = getKeyboardViewport();
					if (target && keyboard) {
						// Present the incoming field as centred in the visible band: WebKit's reveal is a no-op.
						consumePreempted();
						const rect = target.getBoundingClientRect();
						restorePreempted = overrideGeometryDuringFocus(
							target,
							(keyboard.top + keyboard.bottom - rect.top - rect.bottom) / 2,
						);
					}
					schedule();
					return;
				}
				release();
			},
			{ capture: true },
		),
		on(win, "scroll", () => {
			if (restoreWindowScroll()) {
				schedule();
			}
		}),
		on(
			doc,
			"pointerdown",
			() => {
				// A finger down owns the scroll position: stop aligning until focus or the viewport moves.
				if (session.focusedTarget) {
					cancelFrame?.();
					cancelFrame = null;
				}
				cancelRealign?.();
				cancelRealign = null;
				scrollElement = null;
			},
			{ capture: true },
		),
	];
	if (visualViewport) {
		cleanups.push(
			on(visualViewport, "resize", onViewportUpdate),
			on(visualViewport, "scroll", onViewportUpdate),
			on(win, "resize", onViewportUpdate),
		);
	}
	if (capture(activeElement(doc))) {
		schedule();
	}

	return () => {
		for (const cleanup of cleanups) {
			cleanup();
		}
		consumePreempted();
		session.focusedTarget = null;
		slack.restore();
		cancelFrame?.();
		cancelRealign?.();
		session.getKeyboardViewport = null;
		reader.destroy();
		root.style.removeProperty(DrawerViewportCssVariables.keyboardInset);
	};
}

/**
 * How far to scroll a field into the band from `clippedTop` to `clippedBottom` by the least
 * distance: 0 while it is inside, its top aligned when it is taller than the band. The margin
 * shrinks to the room a tall field leaves, so its far edge stays in view.
 */
function revealOffset(field: DOMRect, clippedTop: number, clippedBottom: number): number {
	const margin = clamp(
		(clippedBottom - clippedTop - field.height) / 2,
		0,
		KEYBOARD_VISIBILITY_MARGIN,
	);
	if (field.top < clippedTop) {
		return field.top - clippedTop - margin;
	}
	if (field.bottom > clippedBottom) {
		return Math.min(field.bottom - clippedBottom + margin, field.top - clippedTop - margin);
	}
	return 0;
}
