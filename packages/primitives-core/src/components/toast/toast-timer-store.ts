import { type Scheduler, Timeout } from "../../foundation/kernel/index.js";

interface TimerEntry {
	timeout: Timeout | undefined;
	/** When the timeout last started running. */
	start: number;
	/** The full delay, to restart a timer that elapsed while throttled. */
	delay: number;
	/** Time left before the toast closes, excluding paused time. */
	remaining: number;
	callback: () => void;
}

/** What the toasts' timers are given once. */
export interface ToastTimerStoreDeps {
	/** The platform's clock and timers. */
	readonly scheduler: Scheduler;
	/** Whether a timer scheduled now waits for a resume: the stack holds the user's attention. */
	readonly startPaused: () => boolean;
}

/**
 * The toasts' auto-dismiss timers, paused and resumed together: a pause keeps each timer's time
 * left, and a timer scheduled while the stack holds the user's attention starts paused.
 */
export class ToastTimerStore {
	// 1. Inputs
	readonly #scheduler: Scheduler;
	readonly #startPaused: () => boolean;

	// 2. Owned objects
	readonly #timers = new Map<string, TimerEntry>();

	// 3. Public state. Nothing renders it.
	#paused = false;

	constructor(deps: ToastTimerStoreDeps) {
		this.#scheduler = deps.scheduler;
		this.#startPaused = deps.startPaused;
	}

	/** Whether the toast `id` has a timer. */
	has(id: string): boolean {
		return this.#timers.has(id);
	}

	// 4. Intents

	/** Starts a timer that calls `callback` after `delay`, paused if the stack is held. */
	schedule = (id: string, delay: number, callback: () => void): void => {
		const start = this.#scheduler.now();
		const timeout = this.#startPaused() ? undefined : new Timeout(this.#scheduler);
		timeout?.start(delay, () => {
			this.#fired(id);
			callback();
		});
		this.#timers.set(id, { timeout, start, delay, remaining: delay, callback });
	};

	/** Drops the toast's timer. */
	clear = (id: string): void => {
		this.#timers.get(id)?.timeout?.clear();
		this.#timers.delete(id);
		this.#resetPausedIfIdle();
	};

	/** Drops every timer. */
	clearAll = (): void => {
		this.#timers.forEach((timer) => timer.timeout?.clear());
		this.#timers.clear();
		this.#paused = false;
	};

	/** Pauses every timer, keeping the time each has left. */
	pause = (): void => {
		if (this.#paused) {
			return;
		}
		this.#paused = true;
		const now = this.#scheduler.now();
		this.#timers.forEach((timer) => {
			// A timer added while paused never ran: its `remaining` is still the full delay.
			if (timer.timeout) {
				timer.timeout.clear();
				// `start` is stamped on every resume, so repeated pauses don't hand out extra time.
				timer.remaining = Math.max(timer.remaining - (now - timer.start), 0);
			}
		});
	};

	/** Resumes every timer with the time it had left (the full delay if none). */
	resume = (): void => {
		if (!this.#paused) {
			return;
		}
		this.#paused = false;
		this.#timers.forEach((timer, id) => {
			timer.remaining = timer.remaining > 0 ? timer.remaining : timer.delay;
			timer.timeout ??= new Timeout(this.#scheduler);
			timer.timeout.start(timer.remaining, () => {
				this.#fired(id);
				timer.callback();
			});
			timer.start = this.#scheduler.now();
		});
	};

	#fired(id: string): void {
		this.#timers.delete(id);
		this.#resetPausedIfIdle();
	}

	/** With no timer left there is nothing to keep paused: a new toast's timer can pause again. */
	#resetPausedIfIdle(): void {
		if (this.#timers.size === 0) {
			this.#paused = false;
		}
	}
}
