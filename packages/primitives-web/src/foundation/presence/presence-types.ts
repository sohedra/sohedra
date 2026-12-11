export interface WaitForAnimationsOptions {
	/** Waits for `[data-starting-style]` to be removed first (an opening element). */
	waitForStartingStyleRemoved?: boolean | undefined;
	/** Aborts the wait. */
	signal: AbortSignal;
}
