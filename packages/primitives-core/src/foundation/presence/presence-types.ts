import type { Scheduler } from "../kernel/index.js";

/** The transition status of an element that animates in and out. */
export type TransitionStatus = "starting" | "ending" | "idle" | undefined;

export interface PresenceProps {
	/**
	 * Whether the element should be shown. An element open on the first render doesn't go through
	 * `'starting'` unless `animateInitialOpen`, so server-rendered or initially open content
	 * doesn't animate in.
	 */
	readonly open: boolean;
}

/** What a presence is given once. */
export interface PresenceDeps {
	/** The platform's clock and frames: the status settles one frame after it changes. */
	readonly scheduler: Scheduler;
	/**
	 * Whether an open element settles on `'idle'` (instead of `undefined`) after `'starting'`, and
	 * starts out `'idle'` when open on the first render.
	 */
	readonly enableIdleState?: boolean | undefined;
	/** Whether closing waits one frame before `'ending'`, so the closed state paints first. */
	readonly deferEndingState?: boolean | undefined;
	/** Whether an element open on the first render still goes through `'starting'`. */
	readonly animateInitialOpen?: boolean | undefined;
}

/** The fixed modes {@link step} follows. */
export interface PresenceOptions {
	/** `enableIdleState`. */
	readonly idle: boolean;
	/** `deferEndingState`. */
	readonly defer: boolean;
}

/** Where a presence stands: the `open` it reflects, whether it renders and its status. */
export interface PresencePhase {
	readonly open: boolean;
	readonly mounted: boolean;
	readonly status: TransitionStatus;
}
