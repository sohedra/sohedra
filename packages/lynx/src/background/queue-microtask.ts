// The page's own `queueMicrotask`: the build points the free name `queueMicrotask` (and
// `globalThis.queueMicrotask`) in every module of the page's background script here
// (build/plugin/resolve.ts), so Svelte's work queues with the page's promise jobs and its errors
// reach this page's `onError`, wherever the realm's global came from.

import { runSvelte } from "./errors.ts";
import { report } from "./report.ts";

/**
 * Queues `callback` as a reaction of the engine's `Promise`, which the build names here, among the
 * page's promise jobs and `await` continuations: `lynx.queueMicrotask` runs only once those are done
 * (js_task_adapter.cc). What it throws is reported, into Lynx and to the page's `onError`: Svelte
 * runs the effects of a change made in a timer or a promise from here, and rethrows what one throws
 * outside every boundary. Pages of a `LynxGroup` share one background realm (js_realm_manager.cc),
 * whose global `queueMicrotask` is the first page's; each page's script has its own copy of this.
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
