import { deserialize, serialize } from "@ungap/structured-clone";

// Lynx's threads have neither; a polyfill of the app's may add them after Svelte has loaded.
declare const EventTarget: (new () => object) | undefined;
declare const structuredClone: ((value: unknown) => unknown) | undefined;

/** Whether `value` is of the app's `EventTarget`, if it has one. */
export function isEventTarget(value: unknown): boolean {
	return typeof EventTarget !== "undefined" && value instanceof EventTarget;
}

/** What Svelte copies each value of state with that is no plain object, array, `Map` or `Set`. */
export function clone(value: unknown): unknown {
	if (typeof structuredClone !== "undefined") return structuredClone(value);
	switch (typeof value) {
		case "object":
		case "function":
		case "symbol":
			// It throws for a function or a symbol, as the standard's does.
			return value === null ? null : deserialize(serialize(value));
		default:
			return value;
	}
}
