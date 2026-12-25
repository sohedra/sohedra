import { TextRenderable } from "@opentui/core";
import type { BaseRenderable, Renderable, TextNodeRenderable } from "@opentui/core";

import { isBlank } from "../shared/index.ts";
import { isLiveBlock, owners } from "./element-node.ts";
import type { ElementNode } from "./element-node.ts";
import { isLive, nearestLive, siblings } from "./tree-node.ts";
import type { TreeNode } from "./tree-node.ts";

/**
 * Adds text and inline elements to the text that shows what is beside them, as each new item of a
 * list of loose text is. It spares `arrangeRuns` a walk over the whole run for each.
 */
export function joinRun(first: TreeNode, last: TreeNode): boolean {
	const nodes = [...siblings(first, last)].filter(isLive);
	if (nodes.length === 0) return true;
	if (nodes.some(isLiveBlock)) return false;
	const after = nearestLive(last, "nextSibling");
	const run = nearestLive(first, "previousSibling")?.run ?? after?.run ?? null;
	// White space beside white space shows nothing either.
	if (run === null) return !nodes.some(isSeen);
	if (run.isDestroyed) return false;
	const next = after?.run === run ? after.renderable : null;
	for (const node of nodes) {
		insertObject(run, node.renderable, next);
		node.run = run;
	}
	return true;
}

/** Puts new blocks in place where no text is around them to be parted. */
export function placeBlocks(container: ElementNode, first: TreeNode, last: TreeNode): boolean {
	const nodes = [...siblings(first, last)].filter(isLive);
	if (isBesideRun(first.previousSibling, last.nextSibling)) return false;
	if (nodes.some((node) => !isLiveBlock(node) && isSeen(node))) return false;
	let next = nearestLive(last, "nextSibling");
	while (next !== null && !isLiveBlock(next)) {
		next = nearestLive(next, "nextSibling");
	}
	for (const node of nodes) {
		if (isLiveBlock(node)) {
			insertObject(container.renderable!, node.renderable, next?.renderable ?? null);
		}
	}
	return true;
}

/** Takes `node` out of the text that shows it, if something else is left for that text to show. */
export function leaveRun(
	node: TreeNode,
	run: TextRenderable | null,
	{ previous, next }: { previous: TreeNode | null; next: TreeNode | null },
): boolean {
	if (run === null || run.isDestroyed || !isLive(node)) return false;
	const isLeft = hasSeen(run, previous, "previousSibling") || hasSeen(run, next, "nextSibling");
	if (isLeft) {
		run.remove(node.renderable);
	}
	return isLeft;
}

/** Whether there is text on the screen right before or after a place between two siblings. */
export function isBesideRun(previous: TreeNode | null, next: TreeNode | null): boolean {
	const before = isLive(previous) ? previous : previous && nearestLive(previous, "previousSibling");
	const after = isLive(next) ? next : next && nearestLive(next, "nextSibling");
	return (before?.run ?? after?.run ?? null) !== null;
}

/** Whether the text around `node` is on the screen, and stays there with the text `node` has now. */
export function isShownInRun(node: TreeNode): boolean {
	const { run } = node;
	if (run === null || run.isDestroyed) return false;
	return (
		isSeen(node) ||
		hasSeen(run, node.nextSibling, "nextSibling") ||
		hasSeen(run, node.previousSibling, "previousSibling")
	);
}

/** Whether `run` shows more than white space of the nodes from `start` on in one direction. */
function hasSeen(
	run: TextRenderable,
	start: TreeNode | null,
	direction: "previousSibling" | "nextSibling",
): boolean {
	for (let node = start; node !== null && !isLiveBlock(node); node = node[direction]) {
		if (node.run === run && isSeen(node)) return true;
	}
	return false;
}

/** Whether a node of a run is more than white space. */
function isSeen(node: TreeNode): boolean {
	return node.kind !== "text" || !isBlank(node.text);
}

interface Change {
	/** The siblings around what changed. */
	previous: TreeNode | null;
	next: TreeNode | null;
	/** The first of the nodes that are new between them, if any is. */
	inserted: TreeNode | null;
	/** The anonymous text of a node that left. */
	gone: TextRenderable | null;
}

/**
 * After a change to its children, puts `container`'s new block elements in place, and shows each run
 * of text between two blocks in one anonymous `<text>`, as a browser wraps the loose text of a flex
 * container. A run of white space shows nothing.
 */
export function arrangeRuns(container: ElementNode, change: Change): void {
	// Boundary: only a block element holds runs.
	const parent = container.renderable as Renderable;
	let left = change.previous;
	while (left !== null && !isLiveBlock(left)) {
		left = left.previousSibling;
	}
	let right = change.next;
	while (right !== null && !isLiveBlock(right)) {
		right = right.nextSibling;
	}

	const texts: RunTexts = {
		parent,
		had: new Set(change.gone === null ? [] : [change.gone]),
		used: new Set(),
	};
	const objects: { object: Renderable; isNew: boolean }[] = [];
	let run: TreeNode[] = [];
	const endRun = (): void => {
		if (run.length === 0) return;
		const shown = showRun(run, texts);
		run = [];
		if (shown === null) return;
		owners.set(shown.object, container);
		objects.push(shown);
	};
	let isInserted = false;
	const start = left === null ? container.firstChild : left.nextSibling;
	for (let node = start; node !== right && node !== null; node = node.nextSibling) {
		if (node === change.inserted) {
			isInserted = true;
		} else if (node === change.next) {
			isInserted = false;
		}
		if (isLiveBlock(node)) {
			endRun();
			objects.push({ object: node.renderable, isNew: isInserted });
		} else if (isLive(node)) {
			run.push(node);
		}
	}
	endRun();

	for (const text of texts.had) {
		if (texts.used.has(text)) continue;
		owners.delete(text);
		if (!text.isDestroyed) {
			text.destroyRecursively();
		}
	}
	let next = right?.renderable ?? null;
	for (const { object, isNew } of objects.toReversed()) {
		if (isNew) {
			insertObject(parent, object, next);
		}
		next = object;
	}
}

interface RunTexts {
	readonly parent: Renderable;
	/** The texts that showed a part of the runs before the change, and those that still do. */
	readonly had: Set<TextRenderable>;
	readonly used: Set<TextRenderable>;
}

/** Shows `run` in the text that already shows a part of it, or in a new one; blank, in none. */
function showRun(
	run: TreeNode[],
	{ parent, had, used }: RunTexts,
): { object: TextRenderable; isNew: boolean } | null {
	let known: TextRenderable | null = null;
	for (const node of run) {
		if (node.run === null) continue;
		had.add(node.run);
		if (known === null && !used.has(node.run) && !node.run.isDestroyed) {
			known = node.run;
		}
	}
	const isEmpty = !run.some(isSeen);
	const text = isEmpty ? null : (known ?? new TextRenderable(parent.ctx, {}));
	for (const node of run) {
		node.run = text;
	}
	if (text === null) return null;
	used.add(text);
	// Boundary: the object of a text or an inline element is a text node.
	const nodes = run.map((node) => node.renderable as TextNodeRenderable);
	const shown = text.textNode.children;
	if (shown.length !== nodes.length || nodes.some((node, index) => node !== shown[index])) {
		text.textNode.children = nodes;
	}
	return { object: text, isNew: known === null };
}

/** Puts `object` into `parent`, before `next` or last. */
export function insertObject(
	parent: BaseRenderable,
	object: BaseRenderable,
	next: BaseRenderable | null,
): void {
	if (next === null) {
		parent.add(object);
	} else {
		parent.insertBefore(object, next);
	}
}
