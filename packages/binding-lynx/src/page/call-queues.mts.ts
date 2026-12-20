import type { CallAnswer } from "./messages.ts";

/** What a mount's element trees run calls with: when, and where the answer goes. */
export interface MountCalls {
	/** Runs `run` after the flush of the patch being applied. */
	afterFlush(run: () => void): void;
	/** Runs `run` once the platform has also laid that flush out. */
	afterLayout(run: () => void): void;
	/** Answers the mount's call `call`. */
	reply(call: number, answer: CallAnswer): void;
}

export interface CallQueuesDeps {
	requestAnimationFrame(callback: () => void): void;
	/** Sends the answer to the background, stamped with the mount. */
	reply(call: number, answer: CallAnswer): void;
}

/**
 * One mount's calls waiting for a flush or its layout. Android measures a flush in the frame after
 * it, after that frame's callbacks: a UI method before then reads the content from before the
 * update, and a `scrollTo` past its old end fails. So layout calls run at the second frame.
 */
export class CallQueues implements MountCalls {
	private readonly deps: CallQueuesDeps;
	private afterFlushRuns: (() => void)[] = [];
	private afterLayoutRuns: (() => void)[] = [];
	private dropped = false;

	constructor(deps: CallQueuesDeps) {
		this.deps = deps;
	}

	afterFlush(run: () => void): void {
		this.afterFlushRuns.push(run);
	}

	afterLayout(run: () => void): void {
		this.afterLayoutRuns.push(run);
	}

	reply(call: number, answer: CallAnswer): void {
		if (!this.dropped) {
			this.deps.reply(call, answer);
		}
	}

	/** The tree was flushed: what waited for it runs, and what waits for its layout is timed. */
	flushed(): void {
		const afterFlush = this.afterFlushRuns;
		const afterLayout = this.afterLayoutRuns;
		this.afterFlushRuns = [];
		this.afterLayoutRuns = [];
		for (const run of afterFlush) {
			run();
		}
		if (afterLayout.length === 0) return;
		this.deps.requestAnimationFrame(() => {
			this.deps.requestAnimationFrame(() => {
				if (this.dropped) return;
				for (const run of afterLayout) {
					run();
				}
			});
		});
	}

	/** The mount ended: nothing waiting runs, and nothing is answered. */
	drop(): void {
		this.dropped = true;
		this.afterFlushRuns = [];
		this.afterLayoutRuns = [];
	}
}
