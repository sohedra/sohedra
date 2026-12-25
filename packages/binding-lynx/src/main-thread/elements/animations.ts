import { canceledError, RunningAnimation, START } from "../../shared/elements/animations.ts";
import type { AnimateArguments, ElementAnimation } from "../../shared/elements/animations.ts";
import type { AnimationOptions, Keyframe } from "../../shared/elements/keyframes.ts";
import type { ElementFunctions, EngineElement } from "../lynx/element-functions.ts";
import type { Flattening } from "./flattening.ts";

export interface AnimationsDeps {
	readonly lynx: Pick<ElementFunctions, "__ElementAnimate">;
	readonly flattening: Flattening;
	/** Has `around` hear `element`'s event `name` from now; `run` runs the app's own function for it. */
	hear(
		element: EngineElement,
		name: string,
		around: (event: unknown, run: () => number) => number,
	): void;
	/** An element changed: the tree is flushed soon. */
	changed(): void;
}

interface Waiting {
	resolve(): void;
	reject(error: Error): void;
}

/** The animations of the page's elements, and who waits for their ends. */
export class Animations {
	private readonly deps: AnimationsDeps;
	/** By the animations' names. An element that is here has its ends heard. */
	private readonly waiting = new WeakMap<EngineElement, Map<string, Waiting>>();
	/** How many main-thread functions started. */
	private started = 0;

	constructor(deps: AnimationsDeps) {
		this.deps = deps;
	}

	/** Starts an animation for a main-thread function. */
	animate(
		element: EngineElement,
		keyframes: readonly Keyframe[],
		options: AnimationOptions | number,
	): ElementAnimation {
		const reached = {
			start: (start: AnimateArguments) => this.start(element, start),
			control: (control: AnimateArguments) => this.control(element, control),
		};
		return new RunningAnimation(reached, `main-thread-${++this.started}`, keyframes, options);
	}

	/** Starts an animation, and resolves when it ends. */
	start(element: EngineElement, start: AnimateArguments): Promise<void> {
		this.deps.flattening.hold(element);
		const waiting = this.waitingOn(element);
		const ended = new Promise<void>((resolve, reject) => {
			waiting.set(start[1], { resolve, reject });
		});
		this.send(element, start);
		return ended;
	}

	control(element: EngineElement, control: AnimateArguments): void {
		this.send(element, control);
		const [operation, name] = control;
		if (operation !== START) return;
		// It ends now, and Lynx sends no event for the end of a paused one.
		const waiting = this.waiting.get(element);
		waiting?.get(name)?.resolve();
		waiting?.delete(name);
	}

	/** `element` is off the page. Lynx tells nobody of the animations it ends with it. */
	drop(element: EngineElement): void {
		for (const { reject } of this.waiting.get(element)?.values() ?? []) {
			reject(canceledError("The animation's element left the page, or its list row the screen."));
		}
	}

	private send(element: EngineElement, args: AnimateArguments): void {
		this.deps.lynx.__ElementAnimate(element, args);
		this.deps.changed();
	}

	private waitingOn(element: EngineElement): Map<string, Waiting> {
		const known = this.waiting.get(element);
		if (known !== undefined) return known;
		const waiting = new Map<string, Waiting>();
		this.waiting.set(element, waiting);
		// Lynx sends these events only to an element that listens for them.
		for (const name of ENDS) {
			this.deps.hear(element, name, (event, run) => {
				settle(waiting, event);
				return run();
			});
		}
		return waiting;
	}
}

/** Lynx cancels an animation when the app gives its element another CSS `animation`. */
const ENDS = ["animationend", "animationcancel"] as const;

function settle(waiting: Map<string, Waiting>, event: unknown): void {
	// Boundary: Lynx's animation event (`Animation::CreateEventAndSend`), also of an element inside.
	const { type, params } = event as {
		readonly type: (typeof ENDS)[number];
		readonly params: { readonly animation_name: string };
	};
	const ended = waiting.get(params.animation_name);
	if (ended === undefined) return;
	waiting.delete(params.animation_name);
	if (type === "animationend") {
		ended.resolve();
	} else {
		ended.reject(canceledError("Lynx canceled the animation."));
	}
}
