// One object telling others of its events: a popup's open changes, the popup tree's closes, a
// toast manager's calls. FrameChannel carries per-frame values instead.

import type { Listener } from "./kernel-types.js";

/** A typed event emitter whose `on` returns the listener's removal. */
export class Emitter<Events extends Record<string, unknown>> {
	#map = new Map<keyof Events, Set<Listener>>();

	/** Calls every listener of `event` with `data`, in the order they were added. */
	emit<K extends keyof Events>(event: K, data: Events[K]): void {
		this.#map.get(event)?.forEach((listener) => (listener as (data: Events[K]) => void)(data));
	}

	/**
	 * Adds `listener` for `event` and returns its removal, which an effect can return. Adding a
	 * listener it already has changes nothing.
	 */
	on<K extends keyof Events>(event: K, listener: (data: Events[K]) => void): () => void {
		let listeners = this.#map.get(event);
		if (!listeners) {
			listeners = new Set();
			this.#map.set(event, listeners);
		}
		const added = listener as Listener;
		listeners.add(added);
		return () => this.off(event, listener);
	}

	/** Removes `listener` for `event`; removing one it doesn't have changes nothing. */
	off<K extends keyof Events>(event: K, listener: (data: Events[K]) => void): void {
		this.#map.get(event)?.delete(listener as Listener);
	}
}
