import type { MainThreadLynx } from "./lynx.mts.ts";

/**
 * What the main thread's code can reach besides `environment.ts`: `lynx` and the element functions,
 * properties of its global object (`core/runtime/lepusng/bindings/renderer_ng.cc`).
 */
declare global {
	/** `lynx` on the main thread. */
	var lynx: MainThreadLynx;
}
