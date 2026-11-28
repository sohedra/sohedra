/** The keys that press a button, in W3C `key` values. */
const PRESS_KEYS = new Set(["Enter", " "]);

/**
 * The press key (Enter or Space) that went down on one element since it took focus. A held key's
 * auto-repeats press only the element it went down on, as on a native button, never one that took
 * focus after it: the item a popup focused when the key's first press opened it.
 */
export class HeldKey {
	#key: string | null = null;

	/**
	 * A key went down on the element, or auto-repeated (`repeat`): whether it may press the
	 * element. Keys that don't press a button always may.
	 */
	accepts(key: string, repeat: boolean): boolean {
		if (!PRESS_KEYS.has(key)) {
			return true;
		}
		if (!repeat) {
			this.#key = key;
			return true;
		}
		return key === this.#key;
	}

	/** The element took focus: a key held since before then presses nothing on it. */
	reset(): void {
		this.#key = null;
	}
}
