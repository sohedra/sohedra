import type { Row } from "../lists/row-pieces.bts.ts";
import type { ElementTreeBackground } from "./element-tree.bts.ts";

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
