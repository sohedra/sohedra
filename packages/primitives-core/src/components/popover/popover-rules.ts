// Popover's own decisions, as pure functions: facts in, outcome out.

import type { PressType } from "../../foundation/dismiss/index.js";
import type { InteractionType } from "../../foundation/kernel/index.js";
import { REASONS } from "../../foundation/kernel/kernel-reasons.js";
import { POPOVER_BEHAVIOR } from "./popover-behavior.js";

/** A click this soon after a hover-open keeps it open. */
export const PATIENT_CLICK_THRESHOLD = 500;

/** How long the pointer rests on a trigger before a hover opens it. */
export const OPEN_DELAY = 300;

/** Whether a hover-enabled popover was opened by a touch press. */
export function isTouchPressOpen(
	openOnHover: boolean,
	openMethod: InteractionType | null,
	reason: string | null,
): boolean {
	return openOnHover && openMethod === "touch" && reason === REASONS.triggerPress;
}

/**
 * Whether a trigger renders the focus guards that carry Tab into its popup and out of it: the
 * trigger that opened a popover which doesn't trap focus, unless a hover opened it (such a popup
 * takes no focus and has no guard to hand focus to, so Tab follows the document's order).
 */
export function triggerHasFocusGuards(
	openedByTrigger: boolean,
	trapsFocus: boolean,
	reason: string | null,
): boolean {
	return openedByTrigger && !trapsFocus && reason !== REASONS.triggerHover;
}

/**
 * How an outside press dismisses the popover. One that traps focus dismisses on the press itself
 * (`sloppy`) for a mouse too, so the `aria-hidden` on outside elements is removed at once.
 */
export function popoverOutsidePress(modal: boolean | "trap-focus"): {
	mouse: PressType;
	touch: PressType;
} {
	const { mouse, touch } = POPOVER_BEHAVIOR.outsidePress;
	return { mouse: modal === "trap-focus" ? "sloppy" : mouse, touch };
}
