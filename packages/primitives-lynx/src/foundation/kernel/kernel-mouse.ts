import type { LynxMouseEvent } from "@sohedra/svelte-lynx";

import { isPhone } from "./kernel-platform.js";
import type { Props } from "./kernel-types.js";

/** The main button in a mouse event's `buttons`: its number in `button` differs from app to app. */
export const MAIN_BUTTON = 1;

/** The right button, in `buttons` and in `button`, where every app gives it this number. */
export const RIGHT_BUTTON = 2;

/** How long after a release Lynx may still tell of the press as a tap, in ms. */
export const TAP_WITHIN = 100;

/**
 * Props that hear the mouse come onto an element and move over it. Lynx tells of a move as `mouseover`,
 * and as `mousemove` in an app with `alignMouseEventWithW3C` or while a button is down.
 */
export function onMouseMove(onmove: (event: LynxMouseEvent) => void): Props {
	return isPhone() ? {} : { onmouseenter: onmove, onmouseover: onmove, onmousemove: onmove };
}
