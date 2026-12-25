import { isRenderable } from "@opentui/core";
import type { BaseRenderable, TextRenderable } from "@opentui/core";

export type TreeNodeKind = "fragment" | "element" | "text" | "comment";

const watchers = new Set<(parent: TreeNode) => void>();

/** Calls `watcher` with the parent of each node that comes, goes or gets another text. */
export function watchTree(watcher: (parent: TreeNode) => void): () => void {
	watchers.add(watcher);
	return () => watchers.delete(watcher);
}

export function childrenChanged(parent: TreeNode): void {
	for (const watcher of watchers) {
		watcher(parent);
	}
}

/** One node of the app as Svelte builds it. Svelte reads this tree, and never OpenTUI's. */
export class TreeNode {
	readonly kind: TreeNodeKind;
	/** A text's or a comment's text. */
	text: string;
	parent: TreeNode | null = null;
	firstChild: TreeNode | null = null;
	lastChild: TreeNode | null = null;
	previousSibling: TreeNode | null = null;
	nextSibling: TreeNode | null = null;
	/**
	 * The OpenTUI object: a renderable for an element, a text node for a text or an inline element.
	 * It comes when the node is first attached under a node that has one, and stays readable, though
	 * destroyed, after Svelte removed the node.
	 */
	renderable: BaseRenderable | null = null;
	/** For text and inline elements outside a `<text>`: the anonymous one that shows their run. */
	run: TextRenderable | null = null;
	/** For the mark before a portal's content: the mark after it. */
	portalEnd: TreeNode | null = null;
	/** Whether it is one of those marks: the text on its two sides is not one run. */
	isPortalMark = false;

	constructor(kind: TreeNodeKind, text: string) {
		this.kind = kind;
		this.text = text;
	}

	/** Puts the node under `parent`, before `anchor` or last. It has no parent now. */
	insertInto(parent: TreeNode, anchor: TreeNode | null): void {
		this.parent = parent;
		this.nextSibling = anchor;
		this.previousSibling = anchor === null ? parent.lastChild : anchor.previousSibling;
		if (this.previousSibling === null) {
			parent.firstChild = this;
		} else {
			this.previousSibling.nextSibling = this;
		}
		if (anchor === null) {
			parent.lastChild = this;
		} else {
			anchor.previousSibling = this;
		}
		childrenChanged(parent);
	}

	/** Takes the node out of its parent. */
	detach(): void {
		const parent = this.parent;
		if (parent === null) return;
		if (this.previousSibling === null) {
			parent.firstChild = this.nextSibling;
		} else {
			this.previousSibling.nextSibling = this.nextSibling;
		}
		if (this.nextSibling === null) {
			parent.lastChild = this.previousSibling;
		} else {
			this.nextSibling.previousSibling = this.previousSibling;
		}
		this.parent = null;
		this.previousSibling = null;
		this.nextSibling = null;
		childrenChanged(parent);
	}
}

/** A node with an object that OpenTUI has not destroyed. */
export type LiveNode = TreeNode & { renderable: BaseRenderable };

/**
 * Whether what happens to `node` reaches the screen's objects: it has one, and OpenTUI has not
 * destroyed it. OpenTUI's owner can destroy any of them at any time.
 */
export function isLive(node: TreeNode | null): node is LiveNode {
	const object = node?.renderable ?? null;
	return object !== null && !(isRenderable(object) && object.isDestroyed);
}

/** The nearest live sibling of `node` in one direction. */
export function nearestLive(
	node: TreeNode,
	direction: "previousSibling" | "nextSibling",
): LiveNode | null {
	let near = node[direction];
	while (near !== null && !isLive(near)) {
		near = near[direction];
	}
	return near;
}

/** The siblings from `first` to `last`. */
export function* siblings(first: TreeNode, last: TreeNode): Generator<TreeNode, void> {
	for (let node: TreeNode | null = first; node !== null; node = node.nextSibling) {
		yield node;
		if (node === last) return;
	}
}

/** The outermost node around `node`, or `node` itself. */
export function topOf(node: TreeNode): TreeNode {
	let top = node;
	while (top.parent !== null) {
		top = top.parent;
	}
	return top;
}

/**
 * Marks for content in an element it is not written in, a portal's or a layer's. Svelte empties an
 * element by a walk over its children, and the walk passes what is between these.
 */
export function createPortalMarks(): { start: TreeNode; end: TreeNode } {
	const start = new TreeNode("comment", "");
	const end = new TreeNode("comment", "");
	start.portalEnd = end;
	start.isPortalMark = true;
	end.isPortalMark = true;
	return { start, end };
}

/**
 * The order of two nodes: below 0 when `first` comes first (a node comes before what is inside it),
 * above 0 when `second` does. For nodes of separate trees, the order of their tops: `ofTops`.
 */
export function compareNodes(
	first: TreeNode,
	second: TreeNode,
	ofTops: (first: TreeNode, second: TreeNode) => number,
): number {
	if (first === second) return 0;
	let a = first;
	let b = second;
	let depthA = depthOf(a);
	let depthB = depthOf(b);
	for (; depthA > depthB; depthA--) {
		a = a.parent!;
	}
	if (a === b) return 1;
	for (; depthB > depthA; depthB--) {
		b = b.parent!;
	}
	if (a === b) return -1;
	while (a.parent !== b.parent) {
		a = a.parent!;
		b = b.parent!;
	}
	return a.parent === null ? ofTops(a, b) : compareSiblings(a, b);
}

function depthOf(node: TreeNode): number {
	let depth = 0;
	for (let parent = node.parent; parent !== null; parent = parent.parent) {
		depth++;
	}
	return depth;
}

/** Walks from both to the end at once: the cost is their distance, not their place in a long list. */
function compareSiblings(a: TreeNode, b: TreeNode): number {
	let afterA = a.nextSibling;
	let afterB = b.nextSibling;
	while (afterA !== null || afterB !== null) {
		if (afterA === b) return -1;
		if (afterB === a) return 1;
		afterA = afterA === null ? null : afterA.nextSibling;
		afterB = afterB === null ? null : afterB.nextSibling;
	}
	return 0;
}

/** Nodes Svelte removed. Their objects live until `destroyLeaving` (element-tree.ts). */
export const leaving: Set<TreeNode> = new Set();

/** Whether Svelte removed `node`, or what it is in, a moment ago. */
export function isLeaving(node: TreeNode): boolean {
	for (let top: TreeNode | null = node; top !== null; top = top.parent) {
		if (leaving.has(top)) return true;
	}
	return false;
}
