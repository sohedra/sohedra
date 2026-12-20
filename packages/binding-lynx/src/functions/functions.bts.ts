import type { JsonValue } from "../elements/attribute-values.ts";
import type { CallAnswer } from "../page/messages.ts";
import { isMainThreadFunction, MainThreadRef } from "./main-thread-function.ts";
import type { BackgroundFunction, MainThreadElement, Sent } from "./main-thread-function.ts";

// The app's modules make refs before there is a page.
let nextId = 1;

/**
 * Makes a ref for main-thread functions: of the element it is given to as `main-thread:ref`, or of
 * the value `initial`, which crosses as JSON.
 */
export function mainThreadRef<Value = MainThreadElement>(): MainThreadRef<Value | null>;
export function mainThreadRef<Value>(initial: Value): MainThreadRef<Value>;
export function mainThreadRef(initial: unknown = null): MainThreadRef<unknown> {
	return new MainThreadRef(nextId++, initial);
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

/** `value` as JSON text for the main thread, with the functions and refs in it. Throws what JSON does. */
export function jsonForMainThread(value: unknown): JsonValue {
	const sent = new Set<Sent>();
	const json = JSON.stringify(
		value,
		function note(this: Record<string, unknown>, key, read: unknown) {
			// `read` is what `toJSON` made of it.
			const own = this[key];
			if (own instanceof MainThreadRef) {
				sent.add(own);
			}
			if (isMainThreadFunction(own)) {
				for (const each of own.background) {
					// Before JSON comes to it, which reads the id.
					each.id ??= nextId++;
					sent.add(each);
				}
			}
			return read;
		},
	);
	return { json, sent: [...sent] };
}

export interface SentToMainThreadDeps {
	/** Asks the main thread to tell when it no longer holds the function `id`. */
	freeFunction(id: number): void;
	/** Tells the main thread that nothing on the background has the ref `id` anymore. */
	freeRef(id: number): void;
	/** Returns an object at whose end `gone` is called. */
	observer(gone: () => void): unknown;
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
 * One mount's background functions that the main thread may call. Each is kept while an element or a
 * call has it, and then until the main thread tells that no function there has it.
 */
export class SentToMainThread {
	private readonly deps: SentToMainThreadDeps;
	private readonly callables = new Map<number, Callable>();

	constructor(deps: SentToMainThreadDeps) {
		this.deps = deps;
	}

	/** One more place sends these. */
	hold(sent: readonly Sent[]): void {
		for (const each of sent) {
			if (each instanceof MainThreadRef) {
				this.observe(each);
			} else if (each.id !== null) {
				const callable = this.callables.get(each.id) ?? new Callable(each);
				this.callables.set(each.id, callable);
				callable.users++;
			}
		}
	}

	/** One place less sends these. */
	letGo(sent: readonly Sent[]): void {
		for (const each of sent) {
			if (each instanceof MainThreadRef || each.id === null) continue;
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

	private observe(ref: MainThreadRef<unknown>): void {
		const { id } = ref;
		ref.observer ??= this.deps.observer(() => this.deps.freeRef(id));
	}
}

function isFunction(value: unknown): value is (...args: unknown[]) => unknown {
	return typeof value === "function";
}
