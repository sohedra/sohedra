import type { SentEvent } from "./kernel-types.js";

let last: { id: string; event: SentEvent } | undefined;

/**
 * One object for one tap or key, whichever listener got it. Core matches a claim to a press by the event
 * object; the binding hands each listener its own copy, so an event is known again by its type, time and
 * target.
 */
export function sameEvent<E extends SentEvent>(event: E): E {
	const id = `${event.type}:${event.timestamp}:${String(event.target?.uid)}`;
	if (last?.id === id) return last.event as E;
	last = { id, event };
	return event;
}
