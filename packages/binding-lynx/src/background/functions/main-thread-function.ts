import { untrack } from "svelte";

import { isGesture } from "../../shared/elements/gestures.ts";
import type {
	BackgroundFunction,
	MainThreadElement,
	MainThreadRef,
} from "../../shared/main-thread-function.ts";
import {
	isMainThreadFunction,
	isMainThreadRef,
	RefHandle,
} from "../../shared/main-thread-function.ts";
import { attributeValue } from "../elements/attributes.ts";
import type { AttributeValue, MainThreadValue } from "../elements/attributes.ts";
import type { ElementNode } from "../elements/element-node.ts";
import { refuseElement } from "../elements/tree-node.ts";
import { nextFunctionId } from "./background-function.ts";
import { follow } from "./follow-changes.svelte.ts";

/**
 * Svelte set the `main-thread:` attribute `name` of `element` to `set`. `write` gets what the element
 * holds for it: now, and again whenever a value that a function or a gesture captured changes, since
 * Svelte doesn't set an attribute again whose value is the same function.
 */
export function setForMainThread(
	element: ElementNode,
	name: string,
	set: unknown,
	write: (value: AttributeValue) => void,
): void {
	element.stopFollowing(name);
	// Untracked: an effect that read what the value captured would run again for nothing.
	write(untrack(() => mainThreadValue(set)));
	if (isMainThreadFunction(set) || isGesture(set)) {
		const stop = follow(() => write(mainThreadValue(set)));
		element.followAs(name, stop);
	}
}

/** What an element holds for `value` on a `main-thread:` attribute. */
function mainThreadValue(value: unknown): AttributeValue {
	const isItsOwn = isMainThreadFunction(value) || isMainThreadRef(value) || isGesture(value);
	if (!isItsOwn) return attributeValue(value);
	try {
		return jsonForMainThread(value);
	} catch (error) {
		return { unsendable: String(error) };
	}
}

/**
 * `value` as JSON text for the main thread, with the background functions and the refs in it.
 * Throws what JSON does.
 */
export function jsonForMainThread(value: unknown): MainThreadValue {
	const sent = new Set<BackgroundFunction>();
	const refs = new Set<RefHandle>();
	const json = JSON.stringify(
		value,
		function note(this: Record<string, unknown>, key, read: unknown) {
			// `read` is what `toJSON` made of it.
			const own = this[key];
			if (own instanceof RefHandle) {
				refs.add(own);
			}
			if (isMainThreadFunction(own)) {
				for (const each of own.background) {
					// Before JSON comes to it, which reads the id.
					each.id ??= nextFunctionId();
					sent.add(each);
				}
			}
			return refuseElement(key, read);
		},
	);
	return { json, sent: [...sent], refs: [...refs] };
}

// The app's modules make refs before there is a page.
let nextId = 1;

/**
 * Makes a ref for main-thread functions: of the element it is given to as `main-thread:ref`, or of
 * the value `initial`, which crosses as JSON.
 */
export function mainThreadRef<Value = MainThreadElement>(): MainThreadRef<Value | null>;
export function mainThreadRef<Value>(initial: Value): MainThreadRef<Value>;
export function mainThreadRef(initial: unknown = null): MainThreadRef<unknown> {
	return new RefHandle(nextId++, initial);
}
