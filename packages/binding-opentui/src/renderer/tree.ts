// The shape of the tree: where a node is, what comes before it, and which nodes have an OpenTUI
// object.

import type { BaseRenderable } from "@opentui/core";

import { ROOT } from "../shared/index.ts";
import type { OpenTUINode } from "./node.ts";

/**
 * The element each OpenTUI object stands for: its own element's, or for the anonymous `<text>` of
 * a run, the element whose text it shows. An event's target and the focused renderable are found
 * here.
 */
const owners = new WeakMap<BaseRenderable, OpenTUINode>();

export function own(renderable: BaseRenderable, element: OpenTUINode): void {
	owners.set(renderable, element);
}

export function disown(renderable: BaseRenderable): void {
	owners.delete(renderable);
}

/** The element `renderable` stands for; null for one no element of the binding has. */
export function ownerOf(renderable: BaseRenderable): OpenTUINode | null {
	return owners.get(renderable) ?? null;
}

/** Whether `node` is `ancestor` or inside it. */
export function containsNode(ancestor: OpenTUINode, node: OpenTUINode): boolean {
	for (let at: OpenTUINode | null = node; at; at = at.parent) if (at === ancestor) return true;
	return false;
}

/**
 * Tree order of two different nodes: below 0 when `first` comes first (a node comes before what
 * is inside it), above 0 when `second` does. In separate trees, a node under a root comes before
 * one that is not (removed, or not inserted yet); otherwise 0.
 */
export function compareNodes(first: OpenTUINode, second: OpenTUINode): number {
	let a = first;
	let b = second;
	let depthA = 0;
	let depthB = 0;
	for (let node = a.parent; node; node = node.parent) depthA++;
	for (let node = b.parent; node; node = node.parent) depthB++;
	// Climb the deeper node to the depth of the other: if that reaches the other, it was inside it.
	for (; depthA > depthB; depthA--) a = a.parent!;
	if (a === b) return 1;
	for (; depthB > depthA; depthB--) b = b.parent!;
	if (a === b) return -1;
	while (a.parent !== b.parent) {
		a = a.parent!;
		b = b.parent!;
	}
	if (a.parent === null) return Number(a.type !== ROOT) - Number(b.type !== ROOT);
	// Siblings: walk from both towards the end at once, so the cost is the distance between them,
	// not their place in a long list.
	let after: OpenTUINode | null = a.next;
	let before: OpenTUINode | null = b.next;
	while (after !== null || before !== null) {
		if (after === b) return -1;
		if (before === a) return 1;
		after = after && after.next;
		before = before && before.next;
	}
	return 0;
}

/** Puts `node` under `parent`, before `before` (at the end for null). It has no parent yet. */
export function link(parent: OpenTUINode, node: OpenTUINode, before: OpenTUINode | null): void {
	node.parent = parent;
	node.next = before;
	node.prev = before ? before.prev : parent.last;
	if (node.prev) node.prev.next = node;
	else parent.first = node;
	if (before) before.prev = node;
	else parent.last = node;
}

/** Takes `node` out of its parent's children. */
export function unlink(node: OpenTUINode): void {
	const parent = node.parent;
	if (!parent) return;
	if (node.prev) node.prev.next = node.next;
	else parent.first = node.next;
	if (node.next) node.next.prev = node.prev;
	else parent.last = node.prev;
	node.parent = node.prev = node.next = null;
}

/** Whether a node is text or an inline element: what goes in a `<text>`. */
export function isInline(node: OpenTUINode): boolean {
	return node.kind === "text" || (node.type?.inline ?? false);
}

/** The nearest element, itself included, that has an OpenTUI object, across fragments only. */
export function realContainer(node: OpenTUINode | null): OpenTUINode | null {
	let current = node;
	while (current && !(current.kind === "element" && current.renderable)) {
		// Crossing an element without one would leave its subtree.
		if (current.kind !== "fragment") return null;
		current = current.parent;
	}
	return current;
}

/** The shallowest nodes of a subtree that have an OpenTUI object, in order. */
export function topReals(node: OpenTUINode, out: OpenTUINode[] = []): OpenTUINode[] {
	if (node.renderable) out.push(node);
	else for (let child = node.first; child; child = child.next) topReals(child, out);
	return out;
}

function firstReal(node: OpenTUINode, inline: boolean): BaseRenderable | null {
	if (node.renderable) return isInline(node) === inline ? node.renderable : null;
	for (let child = node.first; child; child = child.next) {
		const real = firstReal(child, inline);
		if (real) return real;
	}
	return null;
}

/**
 * The OpenTUI object after `node` under the same container, of the same side: an inline one when
 * `inline`, else a block one. Null appends.
 */
export function nextRealAnchor(node: OpenTUINode, inline: boolean): BaseRenderable | null {
	let current: OpenTUINode = node;
	while (current.parent) {
		for (let sibling = current.next; sibling; sibling = sibling.next) {
			const real = firstReal(sibling, inline);
			if (real) return real;
		}
		if (current.parent.renderable) return null;
		current = current.parent;
	}
	return null;
}
