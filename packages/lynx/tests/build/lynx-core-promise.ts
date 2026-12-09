// lynx-core's `Promise` (`lynx.Promise`, the then/promise library its util/setup-promise.ts builds),
// which Lynx's runtime wrapper names `Promise` in the background's script: not the engine's class,
// no `Symbol.toStringTag`, reactions on the `nextTick` it is given, and `onUnhandled` for a rejection.

/** What lynx-core builds its `Promise` with. */
export interface LynxCorePromiseOptions {
	/** Where its reactions run. */
	nextTick: (callback: () => void) => void;
	/** Hears a rejection that has no handler once the reactions due have run. */
	onUnhandled: (reason: unknown) => void;
}

/** A reaction a caller hands `then`, or anything else, which `then` passes over. */
type Handler = ((value: unknown) => unknown) | null | undefined;

/** A promise of lynx-core's class. */
export interface LynxCorePromise {
	then(onFulfilled?: Handler, onRejected?: Handler): LynxCorePromise;
	catch(onRejected?: Handler): LynxCorePromise;
	finally(onFinally?: unknown): LynxCorePromise;
}

/** lynx-core's `Promise` class: without the engine's newer statics and its `Symbol.toStringTag`. */
export interface LynxCorePromiseConstructor {
	new (executor: Executor): LynxCorePromise;
	resolve(value?: unknown): LynxCorePromise;
	reject(reason?: unknown): LynxCorePromise;
	all(values: Iterable<unknown>): LynxCorePromise;
	race(values: Iterable<unknown>): LynxCorePromise;
}

type Settled = { state: "fulfilled"; value: unknown } | { state: "rejected"; value: unknown };
type Reaction = (settled: Settled) => void;
type Executor = (resolve: (value?: unknown) => void, reject: (reason?: unknown) => void) => void;

/** Makes lynx-core's `Promise`, as a page's `lynx.Promise`. */
export function lynxCorePromise({
	nextTick,
	onUnhandled,
}: LynxCorePromiseOptions): LynxCorePromiseConstructor {
	class LynxPromise {
		#settled: Settled | undefined;
		#reactions: Reaction[] = [];
		/** Its own promises that adopted this one, settled with it. */
		#adopters: Reaction[] = [];
		#handled = false;

		constructor(executor: Executor) {
			if (typeof executor !== "function") throw new TypeError("Promise resolver is not a function");
			let done = false;
			const once =
				<T>(settle: (value: T) => void) =>
				(value: T) => {
					if (done) return;
					done = true;
					settle(value);
				};
			try {
				executor(
					once((value) => this.#resolve(value)),
					once((reason) => this.#settle({ state: "rejected", value: reason })),
				);
			} catch (error) {
				once((reason) => this.#settle({ state: "rejected", value: reason }))(error);
			}
		}

		#resolve(value: unknown): void {
			if (value === this) {
				this.#settle({
					state: "rejected",
					value: new TypeError("A promise cannot resolve to itself"),
				});
				return;
			}
			// Another of its own promises is adopted with no tick between.
			if (value instanceof LynxPromise) {
				value.#handled = true;
				if (value.#settled) this.#settle(value.#settled);
				else value.#adopters.push((settled) => this.#settle(settled));
				return;
			}
			if ((typeof value === "object" && value !== null) || typeof value === "function") {
				let then: unknown;
				try {
					then = (value as { then?: unknown }).then;
				} catch (error) {
					this.#settle({ state: "rejected", value: error });
					return;
				}
				if (typeof then === "function") {
					// As then/promise's `doResolve`: the thenable's `then` is called now, not in a job.
					let done = false;
					try {
						then.call(
							value,
							(next: unknown) => {
								if (done) return;
								done = true;
								this.#resolve(next);
							},
							(reason: unknown) => {
								if (done) return;
								done = true;
								this.#settle({ state: "rejected", value: reason });
							},
						);
					} catch (error) {
						if (!done) {
							done = true;
							this.#settle({ state: "rejected", value: error });
						}
					}
					return;
				}
			}
			this.#settle({ state: "fulfilled", value });
		}

		#settle(settled: Settled): void {
			this.#settled = settled;
			const reactions = this.#reactions;
			const adopters = this.#adopters;
			this.#reactions = [];
			this.#adopters = [];
			for (const reaction of reactions) nextTick(() => reaction(settled));
			for (const adopter of adopters) adopter(settled);
			if (settled.state === "rejected" && !this.#handled)
				nextTick(() => {
					if (!this.#handled) onUnhandled(settled.value);
				});
		}

		// oxlint-disable-next-line unicorn/no-thenable -- a promise class
		then(onFulfilled?: Handler, onRejected?: Handler): LynxPromise {
			this.#handled = true;
			return new LynxPromise((resolve, reject) => {
				const react: Reaction = (settled) => {
					const handler = settled.state === "fulfilled" ? onFulfilled : onRejected;
					if (typeof handler !== "function") {
						if (settled.state === "fulfilled") resolve(settled.value);
						else reject(settled.value);
						return;
					}
					try {
						resolve(handler(settled.value));
					} catch (error) {
						reject(error);
					}
				};
				const settled = this.#settled;
				if (settled) nextTick(() => react(settled));
				else this.#reactions.push(react);
			});
		}

		catch(onRejected?: Handler): LynxPromise {
			return this.then(undefined, onRejected);
		}

		finally(onFinally?: unknown): LynxPromise {
			if (typeof onFinally !== "function") return this.then();
			const run = onFinally as () => unknown;
			return this.then(
				(value: unknown) => LynxPromise.resolve(run()).then(() => value),
				(reason: unknown) =>
					LynxPromise.resolve(run()).then(() => {
						throw reason;
					}),
			);
		}

		static resolve(value?: unknown): LynxPromise {
			if (value instanceof LynxPromise) return value;
			return new LynxPromise((resolve) => resolve(value));
		}

		static reject(reason?: unknown): LynxPromise {
			return new LynxPromise((_resolve, reject) => reject(reason));
		}

		static all(values: Iterable<unknown>): LynxPromise {
			return new LynxPromise((resolve, reject) => {
				const results: unknown[] = [];
				let remaining = 1;
				for (const value of values) {
					const index = results.length;
					results.push(undefined);
					remaining++;
					LynxPromise.resolve(value).then((result: unknown) => {
						results[index] = result;
						if (--remaining === 0) resolve(results);
					}, reject);
				}
				if (--remaining === 0) resolve(results);
			});
		}

		static race(values: Iterable<unknown>): LynxPromise {
			return new LynxPromise((resolve, reject) => {
				for (const value of values) LynxPromise.resolve(value).then(resolve, reject);
			});
		}
	}
	return LynxPromise;
}
