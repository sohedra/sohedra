import { type Scheduler, Timeout } from "../../foundation/kernel/index.js";

/**
 * When NavigationMenu.Positioner skips its transitions (`data-instant`): for the first task of a
 * menu that is open when it mounts, so a default value doesn't animate in from the unpositioned
 * portal, and for 100ms after each window resize.
 */
export class PositionerInstant {
	// 2. Owned objects
	readonly #initial: Timeout;
	readonly #resize: Timeout;
	#instant = $state(false);
	// Bookkeeping nothing renders: whether the initial instant frame still has to end.
	#needsInitialReset: boolean;

	/** Pure: `initiallyOpen` is whether the menu is open when the Positioner mounts. */
	constructor(initiallyOpen: boolean, scheduler: Scheduler) {
		this.#instant = initiallyOpen;
		this.#needsInitialReset = initiallyOpen;
		this.#initial = new Timeout(scheduler);
		this.#resize = new Timeout(scheduler);
	}

	// 3. Public state
	/** Whether the Positioner skips its transitions now. */
	get instant(): boolean {
		return this.#instant;
	}

	// 4. Intents
	/** The menu is open: an initially open one ends its instant frame after this task. */
	opened = (): void => {
		if (!this.#needsInitialReset) {
			return;
		}
		this.#initial.start(0, () => {
			this.#needsInitialReset = false;
			if (!this.#resize.isStarted()) {
				this.#instant = false;
			}
		});
	};

	/** The window resized while open: transitions pause until it rests for 100ms. */
	resize = (): void => {
		this.#instant = true;
		this.#resize.start(100, () => {
			this.#instant = false;
		});
	};

	// 5. Lifetime
	/** The Positioner unmounted. */
	dispose = (): void => {
		this.#initial.clear();
		this.#resize.clear();
	};
}
