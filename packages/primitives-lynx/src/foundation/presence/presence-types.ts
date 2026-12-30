import type { LynxAnimationEvent, LynxElement, LynxTransitionEvent } from "@sohedra/svelte-lynx";

import type { Props } from "../kernel/index.js";

/** What Lynx tells of a transition or a keyframe animation, by its name. */
export type AnimationEvent = LynxAnimationEvent | LynxTransitionEvent;

/** What `useAnimations` returns. */
export interface ElementAnimations {
	/** The listeners that hear the element's animations, for that element. */
	readonly props: Props;
	/**
	 * Calls `done` once the animations that the last update started on `element` have finished, soon
	 * if it started none. Returns what cancels the wait.
	 */
	readonly wait: (element: LynxElement, done: () => void) => () => void;
}

/** What `usePresenceExit` returns. */
export interface PresenceExit {
	/** For the part's element, before the user's props. */
	readonly props: Props;
}
