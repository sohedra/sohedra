// Fake time, for the cases where time is behaviour (a hover delay, a close delay, a group's
// timeout): `useFakeTime()` fakes the clocks for each case of a describe, `rest(ms)` lets time pass.
import { afterEach, beforeEach, vi } from "vitest";

import { settle } from "./kit-frames.js";

/**
 * Fakes the clocks before each case of the enclosing describe and restores them after. Animation
 * frames stay real: a real click doesn't open a popup in async mode without them.
 */
export function useFakeTime(): void {
	beforeEach(() => {
		vi.useFakeTimers({
			toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date", "performance"],
		});
	});
	afterEach(() => {
		vi.useRealTimers();
	});
}

/** Lets `ms` of fake time pass, then applies Svelte's updates. */
export async function rest(ms: number): Promise<void> {
	vi.advanceTimersByTime(ms);
	await settle();
}
