import { clamp } from "@sohedra/primitives-core/foundation/number";
import { on } from "svelte/events";

import { webScheduler, activeElement, contains, getTarget } from "../../foundation/kernel/index.js";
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
		const clippedBottom = Math.min(scrollRect.bottom, keyboard.bottom);
		slack.set(scrollTarget, Math.max(0, scrollRect.bottom - keyboard.bottom));
		const maxScrollTop = Math.max(0, scrollTarget.scrollHeight - scrollTarget.clientHeight);
		if (maxScrollTop <= 0) {
			return;
		}
		const visibleTop = Math.max(scrollRect.top, keyboard.top) + KEYBOARD_VISIBILITY_MARGIN;
		const visibleBottom = clippedBottom - KEYBOARD_VISIBILITY_MARGIN;
		if (visibleBottom <= visibleTop) {
			return;
		}
		const targetRect = target.getBoundingClientRect();
		const destination = Math.round(
			clamp(
				scrollTarget.scrollTop +
					(targetRect.top + targetRect.bottom - visibleTop - visibleBottom) / 2,
				0,
				maxScrollTop,
			),
		);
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
			if (checks <= KEYBOARD_SETTLE_FRAME_LIMIT) {
				schedule();
				return;
			}
		} else if (scrollObserved >= 0) {
			// A scroll is out: leave it while it arrives or progresses; re-issue only once it stalls.
			const current = scrollTarget.scrollTop;
			if (Math.abs(current - destination) <= 1) {
				return;
			}
			if (current !== scrollObserved) {
				scrollObserved = current;
				return;
			}
		}
		scrollElement = scrollTarget;
		scrollDestination = destination;
		scrollChecks = 0;
		scrollObserved = scrollTarget.scrollTop;
		const reduced = win.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
		scrollTarget.scrollTo({ top: destination, behavior: reduced ? "auto" : "smooth" });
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
