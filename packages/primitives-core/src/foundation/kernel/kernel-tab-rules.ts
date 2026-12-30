// Where Tab goes among the elements of a popup.

/**
 * The place, among `count` stops, that Tab moves to from the one at `index` (`-1`: focus is on none
 * of them). `null` when it goes past an end that doesn't wrap, or when there is no stop.
 */
export function nextTabStop(facts: {
	readonly count: number;
	readonly index: number;
	readonly backwards: boolean;
	/** Whether the ends meet: a popup that traps focus, and the app itself. */
	readonly wraps: boolean;
}): number | null {
	const { count, index, backwards, wraps } = facts;
	if (count === 0) {
		return null;
	}
	if (index === -1) {
		return backwards ? (wraps ? count - 1 : null) : 0;
	}
	const next = index + (backwards ? -1 : 1);
	if (next >= 0 && next < count) {
		return next;
	}
	return wraps ? (next + count) % count : null;
}
