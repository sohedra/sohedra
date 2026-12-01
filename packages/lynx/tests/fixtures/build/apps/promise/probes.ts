// What the page's own code sees of `Promise` and of the microtask queue. A test runs the same
// functions in Node for the standard's answers.

/** Whether an async function's result is a `Promise`, and a promise's tag. */
export function promiseFacts(): { asyncResultIsPromise: boolean; tag: string } {
	return {
		asyncResultIsPromise: (async () => {})() instanceof Promise,
		tag: Object.prototype.toString.call(Promise.resolve()),
	};
}

/**
 * The order in which promise reactions, `queueMicrotask` callbacks, `await` continuations, a
 * thenable and a timer run, queued in one task; `done` gets it once the timer has run.
 */
export function microtaskOrder(done: (order: string[]) => void): void {
	const order: string[] = [];
	setTimeout(() => {
		order.push("timeout0");
		done(order);
	}, 0);
	void Promise.resolve()
		.then(() => order.push("P1"))
		.then(() => order.push("P2"))
		.then(() => order.push("P3"))
		.then(() => order.push("P4"));
	queueMicrotask(() => {
		order.push("qm1");
		queueMicrotask(() => order.push("qm2"));
	});
	void (async () => {
		order.push("a0");
		// oxlint-disable-next-line typescript/await-thenable -- the probe: an await of a plain value
		await undefined;
		order.push("a1");
		// oxlint-disable-next-line typescript/await-thenable -- the probe: an await of a plain value
		await undefined;
		order.push("a2");
	})();
	void (async () => {
		await Promise.resolve();
		order.push("awaitP");
	})();
	void Promise.resolve()
		.then(() => Promise.resolve("x"))
		.then(() => order.push("returnedP"));
	void new Promise((resolve) =>
		resolve({
			// oxlint-disable-next-line unicorn/no-thenable -- the probe: a promise resolved with a thenable
			then(fulfill: (value: number) => void) {
				order.push("thenable.then");
				fulfill(1);
			},
		}),
	).then(() => order.push("thenableDone"));
	void Promise.reject(new Error("caught")).catch(() => order.push("caught"));
	order.push("sync end");
}
