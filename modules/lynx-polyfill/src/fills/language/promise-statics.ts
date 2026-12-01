// ES2024's `Promise.withResolvers` and ES2025's `Promise.try` on the engine's `Promise`, by
// core-js's modules: ECMA-262 § 27.2.4. Lynx's runtime wrapper names lynx-core's `Promise` in the
// background's bundle instead, unless the build names this one, as Sohedra's does (lynx-promise.ts
// fills lynx-core's); the engine's is the one `async` functions return.
// Leaves out nothing.

import { globalScope } from "../globals.ts";
import { fillFromCoreJs } from "./core-js.ts";

/**
 * PrimJS lacks them on both threads.
 *
 * @workaround language-promise-statics kind=lynx-gap delete-when="the engine of the oldest Lynx the package supports has Promise.withResolvers and Promise.try"
 */
export function fillPromiseStatics(): void {
	// Boundary: the engine's own `Promise`, which the background's bundle does not name.
	const engine = globalScope["Promise"] as object;
	fillFromCoreJs([
		["es.promise.with-resolvers", engine, "withResolvers"],
		["es.promise.try", engine, "try"],
	]);
}
