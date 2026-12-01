// A package that asks whether a value is a promise, as libraries do: zod with `instanceof Promise`,
// Svelte's server renderer with its tag.
export function promiseFacts() {
	return {
		asyncResultIsPromise: (async () => {})() instanceof Promise,
		tag: Object.prototype.toString.call(Promise.resolve()),
	};
}
