import { scrollArrowVisibility } from "./select-rules.js";

/**
 * Select's scroll arrows: how many are mounted, and which the list's scroll position shows. The
 * select owns it.
 */
export class SelectScrollArrows {
	// 2. Owned objects
	#upVisible = $state(false);
	#downVisible = $state(false);
	#count = $state(0);

	// 3. State
	/** Whether scroll arrows are rendered (the list then hides its own scrollbar). */
	readonly rendered: boolean = $derived(this.#count > 0);

	/** Whether the up scroll arrow shows. */
	get upVisible(): boolean {
		return this.#upVisible;
	}

	/** Whether the down scroll arrow shows. */
	get downVisible(): boolean {
		return this.#downVisible;
	}

	// 4. Intents
	/** The scroller measured these sizes at `scrollTop`: the arrows its position calls for show. */
	measure = (scrollHeight: number, clientHeight: number, scrollTop: number): void => {
		const { up, down } = scrollArrowVisibility(scrollHeight, clientHeight, scrollTop);
		this.#upVisible = up;
		this.#downVisible = down;
	};

	/** The arrows hide until measured again: the items changed while aligned, or the popup went. */
	hide = (): void => {
		this.#upVisible = false;
		this.#downVisible = false;
	};

	/** A scroll arrow mounted. Returns its unregistration. */
	register = (): (() => void) => {
		this.#count += 1;
		return () => {
			this.#count = Math.max(0, this.#count - 1);
		};
	};
}
