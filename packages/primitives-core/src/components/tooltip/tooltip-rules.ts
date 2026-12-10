// Tooltip's own decisions, as pure functions: facts in, outcome out.

import type { InstantType } from "../../foundation/kernel/index.js";
import { REASONS } from "../../foundation/kernel/kernel-reasons.js";
import type { TooltipInstantType, TooltipTrackCursorAxis } from "./tooltip-types.js";

/** How long the pointer rests on a trigger before a hover opens its tooltip. */
export const TOOLTIP_OPEN_DELAY = 600;

/** How long after a close the next tooltip of a Provider's group still opens instantly. */
export const TOOLTIP_GROUP_TIMEOUT = 400;

/**
 * Why the tooltip skips its transitions: `delay` while it opens in its group's instant phase or
 * closes because another tooltip of the group opened (a close without a reason), else the stored
 * type when it is one a tooltip shows (`focus`, `dismiss`).
 */
export function tooltipInstantType(
	ending: boolean,
	reason: string | null,
	instantPhase: boolean,
	stored: InstantType,
): TooltipInstantType {
	if ((ending && reason === REASONS.none) || (!ending && instantPhase)) {
		return "delay";
	}
	return stored === "focus" || stored === "dismiss" ? stored : undefined;
}

/** The Positioner's `instant`: `tracking-cursor` while the tooltip follows the cursor. */
export function tooltipPositionerInstant(
	trackCursorAxis: TooltipTrackCursorAxis,
	instant: TooltipInstantType,
): string | undefined {
	return trackCursorAxis !== "none" ? "tracking-cursor" : instant;
}

/**
 * Whether the Positioner lets pointer input through: while closed, while it follows the cursor
 * on both axes, and when the popup isn't hoverable.
 */
export function tooltipPositionerIgnoresPointer(
	open: boolean,
	trackCursorAxis: TooltipTrackCursorAxis,
	disableHoverablePopup: boolean,
): boolean {
	return !open || trackCursorAxis === "both" || disableHoverablePopup;
}

/** Whether the pointer can travel from the trigger onto the popup without closing it. */
export function isTooltipPopupHoverable(
	disableHoverablePopup: boolean,
	trackCursorAxis: TooltipTrackCursorAxis,
): boolean {
	return !disableHoverablePopup && trackCursorAxis !== "both";
}

/**
 * Whether the Root's interactions (dismissal, cursor tracking) run: while open or mounted, and
 * while an enabled tooltip follows the cursor, which starts before it opens.
 */
export function tooltipInteractionsActive(
	open: boolean,
	mounted: boolean,
	disabled: boolean,
	trackCursorAxis: TooltipTrackCursorAxis,
): boolean {
	return open || mounted || (!disabled && trackCursorAxis !== "none");
}

/**
 * A trigger's hover open delay in its delay group: none while the group is active under a
 * Provider, else the trigger's own, the Provider's, or `fallback`.
 */
export function groupOpenDelay(
	groupActive: boolean,
	triggerDelay: number | undefined,
	providerDelay: number | undefined,
	fallback: number,
): number {
	return groupActive ? 0 : (triggerDelay ?? providerDelay ?? fallback);
}

/** A trigger's hover close delay: its own, else its Provider's, else none. */
export function groupCloseDelay(
	triggerCloseDelay: number | undefined,
	providerCloseDelay: number | undefined,
): number {
	return triggerCloseDelay ?? providerCloseDelay ?? 0;
}
