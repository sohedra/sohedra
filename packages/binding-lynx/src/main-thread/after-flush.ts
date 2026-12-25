import type { CallAnswer } from "../shared/messages/messages.ts";
import type { AnimationFrames } from "./lynx/lynx.ts";

// How Lynx answers a UI method is here too: the method needs the UI that the flush makes.

/** How the parts of a run answer the background's calls: when, and where the answer goes. */
export interface CallQueue {
	/** Runs `run` after the flush of the patch being applied. */
	afterFlush(run: () => void): void;
	/** Runs `run` once the platform has also laid that flush out. */
	afterLayout(run: () => void): void;
	/** Answers the background's call `call`. */
	reply(call: number, answer: CallAnswer): void;
}

/**
 * One run's calls waiting for a flush or its layout. Android measures a flush in the frame after
 * it, after that frame's callbacks: a UI method before then reads the content from before the
 * update, and a `scrollTo` past its old end fails. So layout calls run at the second frame.
 *
 * @workaround layout-after-flush kind=lynx-gap delete-when="a UI method right after a flush reads the new layout on Android"
 */
export class AfterFlushQueues implements CallQueue {
	private readonly globals: AnimationFrames;
	/** Sends the answer to the background, stamped with the run. */
	private readonly sendReply: (call: number, answer: CallAnswer) => void;
	private afterFlushRuns: (() => void)[] = [];
	private afterLayoutRuns: (() => void)[] = [];
	/** What waits for the layout of each flush, in the order of the flushes. */
	private flushes: FlushedRuns[] = [];
	private dropped = false;

	constructor(globals: AnimationFrames, reply: (call: number, answer: CallAnswer) => void) {
		this.globals = globals;
		this.sendReply = reply;
	}

	afterFlush(run: () => void): void {
		this.afterFlushRuns.push(run);
	}

	afterLayout(run: () => void): void {
		this.afterLayoutRuns.push(run);
	}

	reply(call: number, answer: CallAnswer): void {
		if (!this.dropped) {
			this.sendReply(call, answer);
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
		const flush: FlushedRuns = { runs: afterLayout, isLaidOut: false };
		this.flushes.push(flush);
		const { globals } = this;
		globals.requestAnimationFrame(() => {
			globals.requestAnimationFrame(() => {
				flush.isLaidOut = true;
				this.runLaidOut();
			});
		});
	}

	/**
	 * Runs what waits for flushes that are laid out, up to the first that isn't: Lynx calls the
	 * callbacks of one frame in any order (`lepus_raf_manager.cc` keeps them in an unordered map).
	 */
	private runLaidOut(): void {
		while (this.flushes[0]?.isLaidOut === true) {
			for (const run of this.flushes.shift()?.runs ?? []) {
				run();
			}
		}
	}

	/** The run ended: nothing that waits is called, and nothing is answered. */
	drop(): void {
		this.dropped = true;
		this.afterFlushRuns = [];
		this.afterLayoutRuns = [];
		this.flushes = [];
	}
}

/** What runs once the platform has laid a flush out. */
interface FlushedRuns {
	readonly runs: readonly (() => void)[];
	isLaidOut: boolean;
}

/** Lynx's answer to a UI method. */
export interface UIMethodResult {
	readonly code: number;
	readonly data?: unknown;
}

/** Lynx's answer to a UI method as a call's answer: code 0 is success. */
export function uiMethodAnswer(method: string, { code, data }: UIMethodResult): CallAnswer {
	if (code === 0) return { ok: true, value: data ?? null };
	const reason = code === NO_UI ? "the element has no UI" : `Lynx answered code ${code}`;
	return { ok: false, error: new Error(`${method}: ${reason}.`) };
}

/** Lynx's code for a UI method on an element with no UI (`LynxGetUIResult`). */
export const NO_UI = 6;
