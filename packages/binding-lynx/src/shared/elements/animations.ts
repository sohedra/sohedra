import { lynxKeyframes, lynxTiming } from "./keyframes.ts";
import type { AnimationOptions, Keyframe, LynxKeyframes, LynxTiming } from "./keyframes.ts";

/** An animation of an element, as the web's `Animation`. Once it has ended, it doesn't run again. */
export interface ElementAnimation {
	/** Lynx's name for it, which the element's animation events give as `animation_name`. */
	readonly id: string;
	/**
	 * Resolves when it ends by itself or by `finish`. Rejects with an `AbortError` when it is canceled,
	 * or when its element leaves the page or is in a list row that leaves the screen.
	 */
	readonly finished: Promise<void>;
	/** Goes on after `pause`. */
	play(): void;
	pause(): void;
	/** Goes to the end at once. Throws for one that runs forever, which has none. */
	finish(): void;
	/** Ends it, and takes away what it shows, also after the end. */
	cancel(): void;
}

/** What `__ElementAnimate` takes with the element (`Element::AnimateV2`). */
export type AnimateArguments =
	| readonly [operation: typeof START, name: string, LynxKeyframes, LynxTiming]
	| readonly [operation: typeof PLAY | typeof PAUSE, name: string];

/** How a thread reaches an animation's element. */
export interface AnimatedElement {
	/** Starts the animation. Resolves when it ends by itself. */
	start(start: AnimateArguments): Promise<unknown>;
	/** Pauses it, plays it, or ends it by starting it again for a moment. */
	control(control: AnimateArguments): void;
}

export const START = 0;
const PLAY = 1;
const PAUSE = 2;

export class RunningAnimation implements ElementAnimation {
	readonly id: string;
	readonly finished: Promise<void>;
	private readonly element: AnimatedElement;
	private readonly keyframes: LynxKeyframes;
	private readonly timing: LynxTiming;
	private state: "running" | "finished" | "canceled" = "running";
	private abort: (reason: Error) => void = () => {};

	/** Starts it. `id` is for this animation alone: Lynx ignores the start of one with a name it runs. */
	constructor(
		element: AnimatedElement,
		id: string,
		keyframes: readonly Keyframe[],
		options: AnimationOptions | number,
	) {
		this.element = element;
		this.id = id;
		this.keyframes = lynxKeyframes(keyframes);
		this.timing = lynxTiming(options);
		this.finished = new Promise((resolve, reject) => {
			this.abort = reject;
			element.start([START, id, this.keyframes, this.timing]).then(
				() => {
					if (this.state === "running") {
						this.state = "finished";
					}
					resolve();
				},
				(error: unknown) => {
					this.state = "canceled";
					reject(error);
				},
			);
		});
		// As on the web, one nobody waits for isn't reported.
		this.finished.catch(() => {});
	}

	play(): void {
		if (this.state === "running") {
			this.element.control([PLAY, this.id]);
		}
	}

	pause(): void {
		if (this.state === "running") {
			this.element.control([PAUSE, this.id]);
		}
	}

	finish(): void {
		if (this.state !== "running") return;
		if (this.timing.iterations === "infinite") {
			throw new Error("finish: the animation runs forever, so it has no end: cancel it.");
		}
		this.endWith(this.timing.fill);
	}

	cancel(): void {
		const { fill } = this.timing;
		const isShown = this.state === "running" || fill === "forwards" || fill === "both";
		if (this.state === "canceled" || !isShown) return;
		this.state = "canceled";
		this.abort(canceledError("The animation was canceled."));
		this.endWith("none");
	}

	/**
	 * Starts it again for a moment. Lynx's own cancel takes every animation off the element, a CSS one
	 * too, and its finish does nothing.
	 *
	 * @workaround end-one-animation kind=lynx-bug delete-when="Lynx cancels and finishes one animation of an element"
	 */
	private endWith(fill: string): void {
		const timing = { ...this.timing, duration: 1, delay: 0, iterations: 1, fill };
		const direction = isReversedAtEnd(this.timing) ? "reverse" : "normal";
		this.element.control([START, this.id, this.keyframes, { ...timing, direction }]);
	}
}

/** What `finished` rejects with, by the web's name. */
export function canceledError(message: string): Error {
	const error = new Error(message);
	error.name = "AbortError";
	return error;
}

/** Whether the last iteration goes from the last keyframe to the first. */
function isReversedAtEnd({ direction, iterations }: LynxTiming): boolean {
	const isEven = typeof iterations === "number" && Math.ceil(iterations) % 2 === 0;
	switch (direction) {
		case "reverse":
			return true;
		case "alternate":
			return isEven;
		case "alternate-reverse":
			return !isEven;
		default:
			return false;
	}
}
