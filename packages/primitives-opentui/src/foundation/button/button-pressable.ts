import type { MouseEvent, Renderable } from "@opentui/core";

const pressables = new WeakSet<Renderable>();

/** Notes that `box` is a pressable part's. */
export function notePressable(box: Renderable): void {
	pressables.add(box);
}

/** Whether `box` is a pressable part's, also while that is disabled. */
export const isPressable = (box: Renderable): boolean => pressables.has(box);

/** Whether `matches` one of the boxes from the one the mouse is on up to the one that hears `event`. */
export function isOnInner(event: MouseEvent, matches: (box: Renderable) => boolean): boolean {
	for (let at = event.target; at && at !== event.currentTarget; at = at.parent) {
		if (matches(at)) return true;
	}
	return false;
}
