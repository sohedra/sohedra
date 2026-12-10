import { type Point, type Scheduler, Timeout } from "../../foundation/kernel/index.js";

/** How long a touch rests before it counts as a long press. */
export const CONTEXT_MENU_LONG_PRESS_DELAY = 500;

/** How far a touch may move on either axis before a pending long press is canceled. */
const MOVE_THRESHOLD = 10;

/**
 * A single-finger long press: a touch that rests {@link CONTEXT_MENU_LONG_PRESS_DELAY} without
 * moving more than 10 pixels fires once. A second finger, a release or a farther move cancels it.
 */
export class ContextMenuLongPress {
	readonly #timeout: Timeout;
	#start: Point | null = null;

	constructor(scheduler: Scheduler) {
		this.#timeout = new Timeout(scheduler);
	}

	/** Whether a long press is waiting for its delay. */
	get pending(): boolean {
		return this.#timeout.isStarted();
	}

	/** A touch started with `touches` fingers down; `fire` runs once it has rested long enough. */
	start(point: Point, touches: number, fire: (point: Point) => void): void {
		if (touches !== 1) {
			this.cancel();
			return;
		}
		this.#start = point;
		this.#timeout.start(CONTEXT_MENU_LONG_PRESS_DELAY, () => {
			this.#start = null;
			fire(point);
		});
	}

	/** A touch moved. */
	move(point: Point, touches: number): void {
		if (touches !== 1) {
			this.cancel();
			return;
		}
		const start = this.#start;
		if (
			this.pending &&
			start &&
			(Math.abs(point.x - start.x) > MOVE_THRESHOLD || Math.abs(point.y - start.y) > MOVE_THRESHOLD)
		) {
			this.cancel();
		}
	}

	/** The touch ended or was canceled, or the press is no longer wanted. */
	cancel(): void {
		this.#timeout.clear();
		this.#start = null;
	}
}
