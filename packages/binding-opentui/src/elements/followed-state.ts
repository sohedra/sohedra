import type { Renderable } from "@opentui/core";
import { untrack } from "svelte";
import { SvelteMap, SvelteSet } from "svelte/reactivity";

import type { ElementNode, Handler } from "./element-node.ts";
import { rootEffect, throwIn } from "./svelte-internal.ts";
import { isLeaving } from "./tree-node.ts";

/** State that an option of an element reads: what holds it, and what stops following it. */
interface Followed {
	readonly by: unknown;
	readonly stop: () => void;
}

const following = new WeakMap<ElementNode, Map<string, Followed>>();

export const PAINT_HOOKS: ReadonlySet<string> = new Set(["renderBefore", "renderAfter"]);

/**
 * Calls `changed` each time state inside `value` changes, until the option `name` gets another value:
 * Svelte writes an attribute again only for that, not for an array that got one more item. Returns
 * what to give OpenTUI, a copy, since it may compare the next value with the last.
 */
export function followValue(
	element: ElementNode,
	name: string,
	value: unknown,
	changed: () => void,
): unknown {
	const followed = following.get(element)?.get(name);
	if (followed === undefined || followed.by !== value) {
		followed?.stop();
		following.get(element)?.delete(name);
		if (isContainer(value)) {
			follow(element, name, value, effectOf(element, name, value, changed));
		}
	}
	return isContainer(value) ? copyOf(value) : value;
}

function effectOf(
	element: ElementNode,
	name: string,
	value: object,
	changed: () => void,
): () => void {
	// An element that left may come back before it is destroyed, in another place.
	const followAgain = (): void => {
		const followed = following.get(element)?.get(name);
		if (followed?.by !== value) return;
		if (isLeaving(element)) {
			queueMicrotask(followAgain);
			return;
		}
		followed.stop();
		following.get(element)?.delete(name);
		try {
			changed();
		} catch (error) {
			throwIn(element.boundary, error);
		}
	};
	let hasRun = false;
	return () => {
		if (!hasRun) {
			hasRun = true;
			readAll(value, new Set());
			return;
		}
		if (isLeaving(element)) {
			queueMicrotask(followAgain);
			return;
		}
		try {
			readAll(value, new Set());
			untrack(changed);
		} catch (error) {
			throwIn(element.boundary, error);
		}
	};
}

/** The paint hook `hook`, which draws again when state it read changes. */
export function followedHook(element: ElementNode, name: string, hook: Handler): Handler {
	return function (this: unknown, ...args) {
		following.get(element)?.get(name)?.stop();
		let hasRun = false;
		follow(element, name, hook, () => {
			if (hasRun) {
				// Boundary: only block elements have paint hooks.
				(element.renderable as Renderable).requestRender();
				return;
			}
			hasRun = true;
			hook.apply(this, args);
		});
	};
}

/** The object of `element` goes, and with it all that its options followed. */
export function unfollowAll(element: ElementNode): void {
	for (const { stop } of following.get(element)?.values() ?? []) {
		stop();
	}
	following.delete(element);
}

function follow(element: ElementNode, name: string, by: unknown, run: () => void): void {
	let ofElement = following.get(element);
	if (ofElement === undefined) {
		ofElement = new Map();
		following.set(element, ofElement);
	}
	ofElement.set(name, { by, stop: rootEffect(run) });
}

/** Whether `value` holds others that may be state, and is no object of a class of its own. */
function isContainer(value: unknown): value is object {
	if (typeof value !== "object" || value === null) return false;
	const prototype: unknown = Object.getPrototypeOf(value);
	return (
		Array.isArray(value) ||
		prototype === Object.prototype ||
		value instanceof SvelteMap ||
		value instanceof SvelteSet
	);
}

function copyOf(container: object): object {
	if (Array.isArray(container)) return [...container];
	if (container instanceof SvelteMap) return new Map(container);
	if (container instanceof SvelteSet) return new Set(container);
	return { ...container };
}

/** Reads what is inside `container`, so that the effect that runs follows it. */
function readAll(container: object, seen: Set<object>): void {
	if (seen.has(container)) return;
	seen.add(container);
	const isCollection = container instanceof SvelteMap || container instanceof SvelteSet;
	for (const value of isCollection ? container.values() : fieldsOf(container)) {
		if (isContainer(value)) {
			readAll(value, seen);
		}
	}
}

function* fieldsOf(container: object): Generator<unknown> {
	for (const name of Object.keys(container)) {
		// The `value` of a choice is the app's own: OpenTUI never reads it.
		if (name !== "value") {
			yield container[name as keyof typeof container];
		}
	}
}
