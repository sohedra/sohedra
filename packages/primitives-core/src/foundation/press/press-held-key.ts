import type { PressKey } from "./press-types.js";

/**
 * The press key that went down on one element since it took focus. A held key's auto-repeats
 * press only the element it went down on, as on a native button, never one that took focus after
 * it: the item a popup focused when the key's first press opened it.
 */
export class HeldKey {
	#key: PressKey | null = null;

	/**
	 * A key went down on the element, or auto-repeated (`repeat`): whether it may press the
	 * element. A key that presses no button (`null`) always may.
	 */
	accepts(key: PressKey | null, repeat: boolean): boolean {
		if (key === null) {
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
