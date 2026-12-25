import type { ElementTreeBackground } from "./element-tree.ts";
import type { Row } from "./list.ts";

export type TreeNodeKind = "fragment" | "element" | "text" | "comment";

/** One node of the page as Svelte builds it, kept on the background for Svelte to read. */
export class TreeNode {
	readonly kind: TreeNodeKind;
	/** An element's tag; empty for the other kinds. */
	readonly tag: string;
	/** A text's or a comment's text. */
	text: string;
	parent: TreeNode | null = null;
	firstChild: TreeNode | null = null;
	lastChild: TreeNode | null = null;
	previousSibling: TreeNode | null = null;
	nextSibling: TreeNode | null = null;
	/** The element tree that holds the node's Lynx element, from its first crossing to its release. */
	tree: ElementTreeBackground | undefined = undefined;
	/** The id of the node's Lynx element in that tree; 0 without one. */
	elementId = 0;
	/** The list row that Lynx element is in, or is; `null` outside every list. */
	row: Row | null = null;

	constructor(kind: TreeNodeKind, tag: string, text: string) {
		this.kind = kind;
		this.tag = tag;
		this.text = text;
	}

	/** Puts the node under `parent`, before `anchor` or last, taking it from where it was. */
	insertInto(parent: TreeNode, anchor: TreeNode | null): void {
		this.detach();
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
	}
}

/**
 * Tree order: below 0 when `first` comes first, above 0 when `second` does. A node comes before what
 * it holds. Of nodes in separate trees the one on the page comes first; 0 when neither is.
 */
export function compareOrder(first: TreeNode, second: TreeNode): number {
	if (first === second) return 0;
	const firstPath = pathTo(first);
	const secondPath = pathTo(second);
	let depth = 0;
	while (firstPath[depth] !== undefined && firstPath[depth] === secondPath[depth]) {
		depth++;
	}
	const a = firstPath[depth];
	const b = secondPath[depth];
	if (a === undefined) return -1;
	if (b === undefined) return 1;
	if (depth === 0) return Number(isPageRoot(b)) - Number(isPageRoot(a));
	// From both at once: the cost is how far apart they are, not how long their list is.
	let afterA = a.nextSibling;
	let afterB = b.nextSibling;
	while (afterA !== b && afterB !== a) {
		afterA = afterA?.nextSibling ?? null;
		afterB = afterB?.nextSibling ?? null;
	}
	return afterA === b ? -1 : 1;
}

/** The nodes from the top of `node`'s tree to `node`. */
function pathTo(node: TreeNode): TreeNode[] {
	const path: TreeNode[] = [];
	for (let each: TreeNode | null = node; each !== null; each = each.parent) {
		path.push(each);
	}
	return path.reverse();
}

function isPageRoot(node: TreeNode): boolean {
	return node.tree?.root === node;
}

/**
 * For `JSON.stringify` of what goes to the main thread: throws for an element, which stays here. Not
 * as the element's `toJSON`: Svelte calls that too, as it copies state.
 */
export function refuseElement(_key: string, value: unknown): unknown {
	if (value instanceof TreeNode) {
		throw new Error(
			"An element from bind:this can't go to the main thread: use main-thread:ref for one there.",
		);
	}
	return value;
}
