import type { CliRenderer } from "@opentui/core";

import { ElementNode } from "../elements/element-node.ts";
import { forgetRoot } from "../elements/element-tree.ts";
import { isLive, topOf } from "../elements/tree-node.ts";
import type { TreeNode } from "../elements/tree-node.ts";
import { joinDefaultEngine, leaveDefaultEngine } from "./default-engine.ts";
import { listen } from "./listen.ts";

/** What `mountGuarded` returns. */
export interface Mounted<Exports> {
	exports: Exports;
	unmount(): Promise<void>;
}

/** An app or a layer that runs until `end`, or until something else ends it. */
export interface Running<Exports> {
	exports: Exports;
	end(): Promise<void>;
}

/** An app or a layer that is mounted on a renderer. */
interface Part {
	readonly isLayer: boolean;
	readonly target: ElementNode;
	/** Unmounts it and the layers in it. Its promise rejects with the first error of a cleanup. */
	end(): Promise<void>;
}

/** What is mounted on each renderer. */
const mountedOn = new WeakMap<CliRenderer, Set<Part>>();

/**
 * Mounts an app or a layer, which then runs until it is unmounted or its renderer is destroyed. A
 * layer also ends when the app or the layer that its target is in does, and with the last app of the
 * renderer.
 */
export function mountUntilEnd<Exports>(
	{ renderer, target, isLayer }: { renderer: CliRenderer; target: ElementNode; isLayer: boolean },
	mount: () => Mounted<Exports>,
): Running<Exports> {
	const parts = mountedOn.get(renderer) ?? new Set();
	mountedOn.set(renderer, parts);

	// Before it is mounted, so that it ends before what its components have on the renderer does.
	const stopListening = listen(renderer, "destroy", () => {
		if (parts.has(part)) {
			part.end().catch(throwUncaught);
		}
	});
	let ended: Promise<void> | null = null;
	const part: Part = {
		isLayer,
		target,
		end: () =>
			(ended ??= endPart(part, parts, () => {
				stopListening();
				return mounted.unmount();
			}).finally(leaveRenderer)),
	};

	const leaveRenderer = (): void => {
		if (!isLayer && !hasApp(parts)) {
			forgetRoot(target);
			leaveDefaultEngine(renderer);
		}
	};
	if (!isLayer) {
		joinDefaultEngine(renderer);
	}

	let mounted: Mounted<Exports>;
	const before = new Set(parts);
	try {
		mounted = mount();
	} catch (error) {
		stopListening();
		leaveRenderer();
		// What its components mounted before it failed has no app to end with.
		for (const layer of isLayer || hasApp(parts) ? [] : parts) {
			if (!before.has(layer)) {
				layer.end().catch(throwUncaught);
			}
		}
		throw error;
	}
	parts.add(part);
	return { exports: mounted.exports, end: part.end };
}

async function endPart(part: Part, parts: Set<Part>, unmount: () => Promise<void>): Promise<void> {
	parts.delete(part);
	const layers = [...parts].filter(({ isLayer }) => isLayer);
	const isLastApp = !part.isLayer && !hasApp(parts);
	const inTree = layers.filter(({ target }) => isInTree(target));
	const ends = [unmount()];
	for (const layer of layers) {
		const wasInTree = inTree.includes(layer) || !isLive(layer.target);
		const lostItsTarget = wasInTree && !isInTree(layer.target);
		// A cleanup may have ended it already.
		if (parts.has(layer) && (isLastApp || lostItsTarget)) {
			ends.push(layer.end());
		}
	}

	const results = await Promise.allSettled(ends);
	const errors: unknown[] = [];
	for (const result of results) {
		if (result.status === "rejected") {
			errors.push(result.reason);
		}
	}
	if (errors.length === 0) return;
	throwUncaught(...errors.slice(1));
	throw errors[0];
}

function hasApp(parts: Set<Part>): boolean {
	return [...parts].some(({ isLayer }) => !isLayer);
}

/** Whether `node` is in the tree of a renderer: Svelte takes out what it unmounts. */
function isInTree(node: TreeNode): boolean {
	const top = topOf(node);
	return top instanceof ElementNode && top.isRoot;
}

/**
 * Handles an error that nothing in an app or a layer catches. It ends that first, so that the
 * terminal is back when the error ends the process. The errors of failed cleanups follow it.
 */
export function endOnError(end: () => Promise<void>): (error: unknown) => void {
	let errors: unknown[] = [];
	const endAndThrow = async (): Promise<void> => {
		try {
			await end();
		} catch (error) {
			errors.push(error);
		}
		throwUncaught(...errors);
		errors = [];
	};
	return (error) => {
		errors.push(error);
		if (errors.length === 1) {
			// The effects that run now end first.
			queueMicrotask(() => void endAndThrow());
		}
	};
}

/** Throws where the process handles its uncaught errors, as an error in a timer's callback does. */
export function throwUncaught(...errors: unknown[]): void {
	const [first, ...others] = errors;
	if (errors.length === 0) return;
	const endsProcess = process.listenerCount("uncaughtException") === 0;
	if (endsProcess) {
		for (const error of others) {
			console.error(error);
		}
	}
	for (const error of endsProcess ? [first] : errors) {
		queueMicrotask(() => {
			throw error;
		});
	}
}
