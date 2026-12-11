// The API is modelled on runed's `watch` (https://github.com/svecosystem/runed, MIT); no code is
// copied. Unlike runed, each source is compared with `Object.is` and the callback runs only when
// one of them changed.
import { untrack } from "svelte";

import type { WatchCleanup, WatchOptions, WatchFunction, AnyCallback } from "./kernel-types.js";

function create(
	pre: boolean,
	sources: (() => unknown) | readonly (() => unknown)[],
	callback: AnyCallback,
	options: WatchOptions | undefined,
): void {
	const multiple = Array.isArray(sources);
	const getters: readonly (() => unknown)[] = multiple ? sources : [sources as () => unknown];
	// Every source is read on every run, so each one stays tracked.
	const read = () => getters.map((get) => get());
	// A watch can start inside an attachment, which must not depend on its sources.
	let previous = options?.lazy ? untrack(read) : undefined;
	let cleanup: WatchCleanup;

	const run = () => {
		const values = read();
		const last = previous;
		if (last && values.every((value, index) => Object.is(value, last[index]))) {
			return;
		}
		previous = values;
		untrack(() => {
			cleanup?.();
			const before = last ?? getters.map(() => undefined);
			cleanup = multiple ? callback(values, before) : callback(values[0], before[0]);
		});
	};
	// An effect's teardown also runs before each re-run, so the cleanup lives in a second effect
	// that never re-runs: it tears down only on destroy.
	const destroy = () => () => {
		cleanup?.();
		cleanup = undefined;
	};

	// The callback runs when a source changes; its last cleanup runs on destroy.
	if (pre) {
		$effect.pre(run);
		$effect.pre(destroy);
	} else {
		$effect(run);
		$effect(destroy);
	}
}

/**
 * Runs `callback(value, previous)` when `source()` changes (`Object.is`), or `callback(values,
 * previous)` when one of an array of sources does; only the sources are tracked. The callback may
 * return a cleanup and runs first at once unless `lazy`; `watch.pre` uses `$effect.pre`.
 */
export const watch: WatchFunction & { readonly pre: WatchFunction } = Object.assign(
	((sources: never, callback: AnyCallback, options?: WatchOptions) =>
		create(false, sources, callback, options)) as WatchFunction,
	{
		pre: ((sources: never, callback: AnyCallback, options?: WatchOptions) =>
			create(true, sources, callback, options)) as WatchFunction,
	},
);
