// The pointer over a hover trigger: `away()` sends the real pointer off every popup, and
// `fakeHover` / `fakeLeave` send a mouse's events at the fake time a case means.
import { commands } from "vitest/browser";

import { dispatch } from "./kit-events.js";
import { settle } from "./kit-frames.js";

/** The real pointer leaves for the page's top-left corner, away from every popup. */
export async function away(): Promise<void> {
	await commands.parkPointer();
	await settle();
}

/**
 * Fake time: Vitest advances fake timers by 50 ms for every 50 ms a real input takes, so a case that
 * times an input to within a delay sends the pointer's events itself, at the fake time it means.
 */
export function fakeHover(element: Element, init: MouseEventInit = {}): void {
	dispatch(element, "pointerenter", { pointerType: "mouse", ...init });
	dispatch(element, "mouseenter", init);
	dispatch(element, "mousemove", { movementX: 10, movementY: 10, ...init });
}

/** The fake-time counterpart of `away`: the pointer leaves `element` away from the popup. */
export function fakeLeave(element: Element): void {
	dispatch(element, "mouseleave", { clientX: -100, clientY: -100, relatedTarget: document.body });
}
