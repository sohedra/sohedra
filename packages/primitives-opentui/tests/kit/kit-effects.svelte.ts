// Effects in a test: `root` runs code that creates effects inside an effect root, as a component's
// script runs, and destroys it when the test finishes.
import { flushSync } from "svelte";
import { onTestFinished } from "vitest";

/** Runs `fn` in an effect root, flushes its first effects, and destroys it when the test finishes. */
export function root(fn: () => void): void {
	onTestFinished($effect.root(fn));
	flushSync();
}
