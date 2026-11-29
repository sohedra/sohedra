import type { SwipeDirection } from "./gesture-swipe.js";

/**
 * The settled state of a swipe-to-dismiss gesture: whether one is running and the direction it
 * shows. Per-move positions never come here (the platform puts them on the element); the start
 * of a gesture, a change of direction and the release do.
 */
export class SwipeInteraction {
	#swiping = $state(false);
	#direction: SwipeDirection | undefined = $state(undefined);

	/** Whether a gesture is running. */
	get swiping(): boolean {
		return this.#swiping;
	}

	/** The direction the gesture sets out in, then the one it dismissed in. */
	get direction(): SwipeDirection | undefined {
		return this.#direction;
	}

	/** A press started a gesture. */
	start = (): void => {
		this.#swiping = true;
	};

	/** The gesture set out in (or settled on) `direction`. */
	directionChanged = (direction: SwipeDirection | undefined): void => {
		this.#direction = direction;
	};

	/**
	 * The gesture ended. A dismissing release keeps its direction (the exit animates that way);
	 * otherwise the direction clears. Returns whether it dismissed.
	 */
	end = (dismissDirection: SwipeDirection | undefined): boolean => {
		this.#swiping = false;
		this.#direction = dismissDirection;
		return dismissDirection !== undefined;
	};

	/** Back to rest, for a new lifecycle of the same element. */
	reset = (): void => {
		this.#swiping = false;
		this.#direction = undefined;
	};
}
