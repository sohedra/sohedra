import { Timeout } from "./kernel-timeout.js";
import type { FocusLeaveDeps, PlatformTypes } from "./kernel-types.js";
import { watch } from "./kernel-watch.svelte.js";

/**
 * Whether focus that left an element of a group left the group: decided once, a task after the
 * blur (the window's own blur and the next focus come in the same task) and once the platform's
 * focus record has settled. Focus coming back into the group first drops the decision.
 */
export class FocusLeave<T extends PlatformTypes = PlatformTypes> {
	readonly #deps: FocusLeaveDeps<T>;
	readonly #wait: Timeout;
	#left: (() => void) | null = null;
	#due = false;
	// Due, but the record hasn't settled: the watch decides once it has.
	#waiting = $state(false);

	constructor(deps: FocusLeaveDeps<T>) {
		this.#deps = deps;
		this.#wait = new Timeout(deps.scheduler);
	}

	/** Focus left an element of the group: `left` runs if it turns out to be outside. */
	blurred = (left: () => void): void => {
		this.#left = left;
		this.#due = false;
		this.#waiting = false;
		this.#wait.start(0, () => {
			this.#due = true;
			this.#decide();
		});
	};

	/** Focus is in the group again: a pending decision is dropped. */
	entered = (): void => {
		this.#wait.clear();
		this.#left = null;
		this.#due = false;
		this.#waiting = false;
	};

	#decide(): void {
		const focus = this.#deps.focus;
		const left = this.#left;
		if (!this.#due || !left) {
			return;
		}
		if (!focus.settled) {
			this.#waiting = true;
			return;
		}
		this.entered();
		if (!this.#deps.inside(focus)) {
			left();
		}
	}

	/** Decides once the record settles. Called once by the owner's `connect`. */
	connect(): void {
		// A pending decision never outlives the group.
		$effect(() => this.entered);
		// A decision waiting for an unsettled record is made once it has settled, even if no run saw
		// it unsettled. Not lazy: the record is first read when the effect runs, after setup.
		watch(
			() => this.#waiting && this.#deps.focus.settled,
			(ready) => {
				if (ready) {
					this.#decide();
				}
			},
		);
	}
}
