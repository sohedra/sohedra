import { fireEvent, screen } from "@sohedra/svelte-lynx/testing";
import { afterEach, beforeEach, vi } from "vitest";

import { lynxFocusRecord } from "../../src/foundation/kernel/kernel-platform.js";
import { focusMoved } from "./kit-focus.js";

/** Holds the page's timers in a file's tests: `later` runs them. */
export function holdTimers(): void {
	beforeEach(() => void vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] }));
	afterEach(() => {
		vi.useRealTimers();
		// It lives as long as the app, and so past one test's page.
		lynxFocusRecord.moved({ element: null, visible: false });
	});
}

/**
 * `ms` later, with all that the page did in the meantime. 200 is longer than a popup waits before it
 * moves the focus, and than a list waits for its layout.
 */
export async function later(ms = 200): Promise<void> {
	vi.advanceTimersByTime(ms);
	// An event waits until the page has settled.
	await fireEvent(screen.getByTestId("page"), "touchcancel");
	await focusMoved();
}
