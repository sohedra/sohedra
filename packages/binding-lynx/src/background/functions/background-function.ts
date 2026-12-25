import type { BackgroundFunction } from "../../shared/main-thread-function.ts";
import type { CallAnswer } from "../../shared/messages/messages.ts";

// A function keeps its number over the page's reloads, so the numbers are the script's.
let nextId = 1;

/** The number of a function that crosses for the first time. */
export function nextFunctionId(): number {
	return nextId++;
}

/**
 * In a main-thread function, `runOnBackground(save)(value)` calls the background's `save`. The
 * promise has what it returns, and rejects when it throws or the page is gone.
 */
export function runOnBackground<Args extends unknown[], Returned>(
	_run: (...args: Args) => Returned,
): (...args: Args) => Promise<Awaited<Returned>> {
	throw new Error("runOnBackground works only in a main-thread function.");
}

export interface SentToMainThreadDeps {
	/** Asks the main thread to tell when it no longer holds the function `id`. */
	freeFunction(id: number): void;
}

/** A background function the main thread may call. */
class Callable {
	readonly function: BackgroundFunction;
	/** How many places on the background send it. */
	users = 0;
	/** How many times the main thread was asked and hasn't answered. */
	asked = 0;

	constructor(own: BackgroundFunction) {
		this.function = own;
	}
}

/**
 * One run's background functions that the main thread may call. Each is kept while an element or a
 * call has it, and then until the main thread tells that no function there has it.
 */
export class SentToMainThread {
	private readonly deps: SentToMainThreadDeps;
	private readonly callables = new Map<number, Callable>();
	/** What each element has for the main thread, by the element's id and the attribute's name. */
	private readonly kept = new Map<number, Map<string, readonly BackgroundFunction[]>>();

	constructor(deps: SentToMainThreadDeps) {
		this.deps = deps;
	}

	/** Keeps `sent` while the element `id` has them as `name`, in place of what it had there. */
	keep(id: number, name: string, sent: readonly BackgroundFunction[]): void {
		const byName = this.kept.get(id) ?? new Map<string, readonly BackgroundFunction[]>();
		const before = byName.get(name);
		if (before === undefined && sent.length === 0) return;
		this.kept.set(id, byName);
		byName.set(name, sent);
		this.hold(sent);
		this.letGo(before ?? []);
	}

	/** The element `id` left the page: what it had is let go. */
	forget(id: number): void {
		for (const sent of this.kept.get(id)?.values() ?? []) {
			this.letGo(sent);
		}
		this.kept.delete(id);
	}

	/** One more place sends these. */
	hold(sent: readonly BackgroundFunction[]): void {
		for (const each of sent) {
			if (each.id !== null) {
				const callable = this.callables.get(each.id) ?? new Callable(each);
				this.callables.set(each.id, callable);
				callable.users++;
			}
		}
	}

	/** One place less sends these. */
	letGo(sent: readonly BackgroundFunction[]): void {
		for (const each of sent) {
			if (each.id === null) continue;
			const callable = this.callables.get(each.id);
			if (callable === undefined) continue;
			callable.users--;
			if (callable.users === 0) {
				callable.asked++;
				this.deps.freeFunction(each.id);
			}
		}
	}

	/** The main thread no longer holds these, as far as it was asked. */
	freed(ids: readonly number[]): void {
		for (const id of ids) {
			const callable = this.callables.get(id);
			if (callable === undefined) continue;
			callable.asked--;
			// One sent again meanwhile is asked for again.
			if (callable.users === 0 && callable.asked === 0) {
				this.callables.delete(id);
			}
		}
	}

	/** Calls the function `id` with `args`, a list as JSON text. */
	async call(id: number, args: string): Promise<CallAnswer> {
		try {
			const run = this.callables.get(id)?.function.read();
			if (!isFunction(run)) {
				throw new TypeError("runOnBackground was given no function of the background's.");
			}
			// Boundary: the main thread writes the arguments as a list.
			return { ok: true, value: await run(...(JSON.parse(args) as unknown[])) };
		} catch (error) {
			return { ok: false, error };
		}
	}
}

function isFunction(value: unknown): value is (...args: unknown[]) => unknown {
	return typeof value === "function";
}
