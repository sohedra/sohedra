// NavigationMenu's pure decisions: its delays, the direction a switch between items moves in, the
// keys that open an item or move along the list, and the closes that return focus.
import type { Rect } from "../../foundation/kernel/index.js";
import { REASONS } from "../../foundation/kernel/kernel-reasons.js";
import type {
	NavigationMenuActivationDirection,
	NavigationMenuOrientation,
} from "./navigation-menu-types.js";

/** How long the pointer rests on a trigger before its content opens, in milliseconds. */
export const NAVIGATION_MENU_OPEN_DELAY = 50;
/** How long the menu waits before closing once the pointer left, in milliseconds. */
export const NAVIGATION_MENU_CLOSE_DELAY = 50;
/** A press this soon after a hover opening keeps the content open, in milliseconds. */
export const NAVIGATION_MENU_PATIENT_CLICK_THRESHOLD = 500;

// Closes after which focus doesn't return to the trigger: the pointer or focus left the menu.
const BLOCKED_RETURN_FOCUS_REASONS: readonly string[] = [
	REASONS.triggerHover,
	REASONS.outsidePress,
	REASONS.focusOut,
];

/** Where the previous and the newly activated trigger sit, measured by the platform. */
export interface ActivationRects {
	readonly previous: Pick<Rect, "x" | "y">;
	readonly next: Pick<Rect, "x" | "y">;
}

/**
 * The direction content moves in when another trigger is activated: along the orientation,
 * towards the new trigger; `undefined` when it sits level with the previous one along that axis
 * (the direction then stays as it was).
 */
export function activationDirectionBetween(
	orientation: NavigationMenuOrientation,
	rects: ActivationRects,
): Exclude<NavigationMenuActivationDirection, null> | undefined {
	const { previous, next } = rects;
	if (orientation === "horizontal" && next.x !== previous.x) {
		return next.x > previous.x ? "right" : "left";
	}
	if (orientation === "vertical" && next.y !== previous.y) {
		return next.y > previous.y ? "down" : "up";
	}
	return undefined;
}

/**
 * Whether `key` opens a top-level trigger's content: ArrowDown in a horizontal menu, the
 * inline-end arrow in a vertical one.
 */
export function isOpenKey(
	orientation: NavigationMenuOrientation,
	key: string,
	rtl: boolean,
): boolean {
	const verticalOpenKey = rtl ? "ArrowLeft" : "ArrowRight";
	return (
		(orientation === "horizontal" && key === "ArrowDown") ||
		(orientation === "vertical" && key === verticalOpenKey)
	);
}

/** Whether `key` moves along the menu's orientation (the top-level list keeps it to itself). */
export function isOrientationKey(orientation: NavigationMenuOrientation, key: string): boolean {
	return orientation === "horizontal"
		? key === "ArrowLeft" || key === "ArrowRight"
		: key === "ArrowUp" || key === "ArrowDown";
}

/** Whether focus returns to the trigger after a close for `reason`: not when the user left. */
export function returnsFocusAfter(reason: string | undefined): boolean {
	return !(reason && BLOCKED_RETURN_FOCUS_REASONS.includes(reason));
}
