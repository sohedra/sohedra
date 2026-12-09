// A value Svelte's effects react to, for state the binding keeps in plain code, on Svelte's public
// `createSubscriber`. Its module loads Svelte's URL classes, which extend `URL` and
// `URLSearchParams` as it loads: the background has both, and only the background imports this.

import { untrack } from "svelte";
import { createSubscriber } from "svelte/reactivity";

/** A value an effect that reads it re-runs for, when it is written. */
export interface Signal<Value> {
	read(): Value;
	/** Writes the value, also while Svelte runs an effect: the readers re-run at its next flush. */
	write(value: Value): void;
}

/** A signal holding `value`. */
export function signal<Value>(value: Value): Signal<Value> {
	let current = value;
	let changed: (() => void) | undefined;
	const subscribe = createSubscriber((update) => {
		changed = update;
		return () => {
			changed = undefined;
		};
	});
	return {
		read() {
			subscribe();
			return current;
		},
		write(next) {
			if (next === current) return;
			current = next;
			// Untracked: a write while an effect builds the page is allowed, as from an event.
			if (changed) untrack(changed);
		},
	};
}
