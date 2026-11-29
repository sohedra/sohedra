import { type Scheduler, Timeout, watch } from "../../foundation/kernel/index.js";

/** How long after opening a mouse release may select the item under it, in milliseconds. */
export const SELECTED_DELAY = 400;

// The squared vertical drag (in pixels) after which a release over an unselected item selects it.
const DRAG_THRESHOLD_SQUARED = 64;

/** What the mouse-up gate reads of its select. */
export interface SelectMouseUpStoreProps {
	/** Whether the popup is open. */
	readonly open: boolean;
}

/** What the mouse-up gate is given once. */
export interface SelectMouseUpStoreDeps {
	/** The platform's scheduler, which times the delay after opening. */
	readonly scheduler: Scheduler;
}

/**
 * Whether releasing the mouse over an item selects it, after a press on the trigger opened the
 * popup under the pointer. Right after opening a release selects nothing, so the opening press's
 * release doesn't pick the item it lands on; after {@link SELECTED_DELAY}, or once the pointer
 * has dragged over the items, it does.
 */
export class SelectMouseUpStore {
	// 1. Inputs
	readonly #props: () => SelectMouseUpStoreProps;

	// 2. Owned objects
	readonly #timeout: Timeout;
	// Bookkeeping nothing renders.
	#allowSelected = false;
	#allowUnselected = false;
	#dragY = 0;

	// 3. Public state
	constructor(props: () => SelectMouseUpStoreProps, deps: SelectMouseUpStoreDeps) {
		this.#props = props;
		this.#timeout = new Timeout(deps.scheduler);
	}

	/** Whether a release over an item that is (or isn't) selected selects it. */
	allows(selected: boolean): boolean {
		return selected ? this.#allowSelected : this.#allowUnselected;
	}

	// 4. Intents
	/** The pressed mouse moved over an item by `movementY`. */
	dragged = (movementY: number): void => {
		this.#dragY += movementY;
		if (this.#dragY * this.#dragY >= DRAG_THRESHOLD_SQUARED) {
			this.#allowUnselected = true;
		}
	};

	/** A press or release on an item starts measuring the drag again. */
	resetDrag = (): void => {
		this.#dragY = 0;
	};

	// 5. Lifetime
	/** Follows the popup's open state. Called once by the select's store. */
	connect(): void {
		// A release over an item selects only a moment after opening; a close forgets the drag.
		watch(
			() => this.#props().open,
			(open) => {
				if (open) {
					this.#timeout.start(SELECTED_DELAY, () => {
						this.#allowSelected = true;
						this.#allowUnselected = true;
					});
					return;
				}
				this.#timeout.clear();
				this.#allowSelected = false;
				this.#allowUnselected = false;
				this.#dragY = 0;
			},
		);
		// The delay never outlives the select.
		$effect(() => this.#timeout.clear);
	}
}
