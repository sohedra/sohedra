/**
 * A value that changes every frame of a gesture (a drag's progress), which other parts write onto
 * their elements: it never goes through `$state`, so a frame re-runs nothing reactive.
 * Listeners run on each change; a write equal to the current value is dropped.
 */
export class FrameChannel<V> {
	#value: V;
	readonly #listeners = new Set<() => void>();
	readonly #equals: (a: V, b: V) => boolean;

	constructor(initial: V, equals: (a: V, b: V) => boolean = Object.is) {
		this.#value = initial;
		this.#equals = equals;
	}

	/** The current value. */
	get value(): V {
		return this.#value;
	}

	/** Writes a value and tells the listeners, unless it is equal to the current one. */
	set(next: V): void {
		if (this.#equals(this.#value, next)) {
			return;
		}
		this.#value = next;
		for (const listener of this.#listeners) {
			listener();
		}
	}

	/** Runs `listener` on every change until the returned function is called. */
	subscribe(listener: () => void): () => void {
		this.#listeners.add(listener);
		return () => {
			this.#listeners.delete(listener);
		};
	}
}

/** A finite number, or 0. */
export function finiteOrZero(value: number): number {
	return Number.isFinite(value) ? value : 0;
}
