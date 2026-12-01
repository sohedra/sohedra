// The page's own `queueMicrotask`: the build points the free name `queueMicrotask` (and
// `globalThis.queueMicrotask`) in every module of the page's background script here
// (build/plugin/resolve.ts), so Svelte's work queues with the page's promise jobs and its errors
// reach this page's `onError`, wherever the realm's global came from.

import { runSvelte } from "./errors.ts";
import { report } from "./report.ts";

/**
 * Queues `callback` as a reaction of the engine's `Promise`, among the page's promise jobs and
 * `await` continuations (`lynx.queueMicrotask` runs only after them, js_task_adapter.cc). What it
 * throws is reported, into Lynx and to the page's `onError`: Svelte rethrows from here what an
 * effect throws outside every boundary.
 */
export function queueMicrotask(callback: () => void): void {
	void Promise.resolve().then(() => {
		try {
			runSvelte(callback);
		} catch (error) {
			report(error);
		}
	});
}
