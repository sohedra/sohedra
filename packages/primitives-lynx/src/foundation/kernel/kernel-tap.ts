import type { SentTap } from "./kernel-types.js";

let lastTap: { key: string; event: SentTap } | undefined;

/**
 * One object for one tap, whichever listener got it. Core matches a claim to a press by the event
 * object; the binding hands each listener on the page's root its own copy, so a tap is known again
 * by its type, time and target.
 */
export function sameTap<E extends SentTap>(event: E): E {
	const key = `${event.type}:${event.timestamp}:${String(event.target?.uid)}`;
	if (lastTap?.key === key) return lastTap.event as E;
	lastTap = { key, event };
	return event;
}
