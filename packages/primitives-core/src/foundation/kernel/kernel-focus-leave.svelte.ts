import type { FocusFacts, FocusLeaveDeps, PlatformTypes } from "./kernel-types.js";
import { watch } from "./kernel-watch.svelte.js";

/**
 * Whether focus that left an element of a group left the group: decided once the platform's focus
 * record has reported the move and settled, so a host that reports focus late decides the same.
 * Focus coming back into the group first cancels the leave.
 */
export class FocusLeave<T extends PlatformTypes = PlatformTypes> {
	readonly #deps: FocusLeaveDeps<T>;
	#left: (() => void) | null = null;
	#cancelCheck: (() => void) | null = null;

	constructor(deps: FocusLeaveDeps<T>) {
		this.#deps = deps;
	}

	/** Focus left an element of the group: `left` runs once it is known to be outside. */
	blurred = (left: () => void): void => {
		this.#left = left;
		this.#cancelCheck?.();
		// The record has the move a microtask later on every platform.
		this.#cancelCheck = this.#deps.scheduler.microtask(() => {
			this.#cancelCheck = null;
			this.#decide();
		});
	};

	/** Focus is in the group again: a pending leave is dropped. */
	entered = (): void => {
		this.#left = null;
	};

	#decide(): void {
		const focus: FocusFacts<T> = this.#deps.focus;
		const left = this.#left;
		if (left && focus.settled && !this.#deps.inside(focus)) {
			this.#left = null;
			left();
		}
	}

	/** Decides a pending leave as the record changes. Called once by the owner's `connect`. */
	connect(): void {
		// A pending check never outlives the group.
		$effect(() => () => this.#cancelCheck?.());
		// A pending leave is decided again whenever the record moves or settles.
		watch([() => this.#deps.focus.settled, () => this.#deps.focus.element], () => this.#decide(), {
			lazy: true,
		});
	}
}
