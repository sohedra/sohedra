import { inputText } from "../elements/attribute-values.ts";
import type { AttributeValue } from "../elements/attribute-values.ts";
import { ElementNode } from "../elements/element-node.bts.ts";
import type { ElementTreeBackground } from "../elements/element-tree.bts.ts";
import { eventKey } from "../elements/event-names.ts";
import { ROOT_ID } from "../elements/ops.ts";
import { isInput, isTextElement } from "../elements/tags.ts";
import type { TreeNode } from "../elements/tree-node.bts.ts";
import { rowKeyOf } from "../lists/row-attributes.ts";
import { readMarkup, readRow } from "./markup.ts";
import type { DrawnNode } from "./markup.ts";

/**
 * Makes the first frame's elements the background's own. `markup` is what the main thread drew; its
 * reader gives the ids here that it gave there. What both threads wrote alike is kept and sends
 * nothing; a value that differs is set, and children that differ are inserted and removed. What a
 * list's rows hold is matched when the tree needs it.
 */
export function takeOver(tree: ElementTreeBackground, markup: string): void {
	const { root, nextId } = readMarkup(markup, ROOT_ID + 1);
	tree.hydrate(nextId, () => takeChildren(tree, tree.root, root.children));
}

/** Adopts `parent`'s children that match `drawn`, removes the rest of those, and adds the others. */
function takeChildren(
	tree: ElementTreeBackground,
	parent: TreeNode,
	drawn: readonly DrawnNode[],
): void {
	const children = shownChildren(parent);
	const matches = matchInOrder(children, drawn, parent.tag);
	const kept = new Set(matches.values());
	for (const child of drawn) {
		if (!kept.has(child)) {
			tree.remove(parent, child.id, idsUnder(child));
		}
	}
	for (const [node, match] of matches) {
		tree.adopt(node, match.id);
	}
	// From the last, so that the tree finds the sibling each goes before at once.
	for (const child of children.reverse()) {
		if (!matches.has(child)) {
			tree.add(child);
		}
	}
	for (const [node, match] of matches) {
		if (node instanceof ElementNode) {
			takeAttributes(tree, node, match);
			takeEvents(tree, node, match);
			if (parent.tag === "list") {
				tree.matchLater(node, match.unread.length, () => {
					takeChildren(tree, node, readRow(match));
				});
			} else {
				takeChildren(tree, node, match.children);
			}
		} else if (node.text !== match.text) {
			tree.textChanged(node);
		}
	}
}

/** `parent`'s children in the page: its elements, and its texts, which the tree adds or reports. */
function shownChildren(parent: TreeNode): TreeNode[] {
	const children: TreeNode[] = [];
	for (let child = parent.firstChild; child !== null; child = child.nextSibling) {
		if (child.kind === "element" || child.kind === "text") {
			children.push(child);
		}
	}
	return children;
}

/** Pairs nodes with drawn ones alike, in order: first from both ends, then in between. */
function matchInOrder(
	nodes: readonly TreeNode[],
	drawn: readonly DrawnNode[],
	parentTag: string,
): Map<TreeNode, DrawnNode> {
	const matches = new Map<TreeNode, DrawnNode>();
	let start = 0;
	let nodesEnd = nodes.length;
	let drawnEnd = drawn.length;
	const pair = (nodeIndex: number, drawnIndex: number): boolean => {
		const node = nodes[nodeIndex];
		const match = drawn[drawnIndex];
		if (node === undefined || match === undefined) return false;
		const wanted = likeness(node, parentTag);
		if (wanted === null || wanted !== likeness(match, parentTag)) return false;
		matches.set(node, match);
		return true;
	};
	while (start < nodesEnd && start < drawnEnd && pair(start, start)) {
		start++;
	}
	while (start < nodesEnd && start < drawnEnd && pair(nodesEnd - 1, drawnEnd - 1)) {
		nodesEnd--;
		drawnEnd--;
	}
	let nextDrawn = start;
	// What the drawn ones left don't have, so that no later node searches them all for it again.
	const gone = new Set<string>();
	for (let index = start; index < nodesEnd; index++) {
		const node = nodes[index];
		const wanted = node === undefined ? null : likeness(node, parentTag);
		if (wanted === null || gone.has(wanted)) continue;
		let candidate = nextDrawn;
		while (candidate < drawnEnd && !pair(index, candidate)) {
			candidate++;
		}
		if (candidate < drawnEnd) {
			nextDrawn = candidate + 1;
		} else {
			gone.add(wanted);
		}
	}
	return matches;
}

/** What a node shares with a drawn one alike: the tag, or a row's key; `null` when it can't show. */
function likeness(
	node: { readonly tag: string; readonly attributes?: ReadonlyMap<string, unknown> },
	parentTag: string,
): string | null {
	if (node.tag === "") return isTextElement(parentTag) ? "" : null;
	return parentTag === "list" ? rowKeyOf(node) : node.tag;
}

function takeAttributes(tree: ElementTreeBackground, node: ElementNode, drawn: DrawnNode): void {
	if (isInput(node.tag)) {
		tree.inputHas(node, inputText(drawn.attributes));
	}
	for (const [name, value] of node.attributes) {
		if (valueText(name, value) !== drawnText(name, drawn)) {
			tree.attributeChanged(node, name, value);
		}
	}
	for (const name of drawn.attributes.keys()) {
		if (!node.attributes.has(name) && drawnText(name, drawn) !== absent(name)) {
			tree.attributeChanged(node, name, null);
		}
	}
}

function takeEvents(tree: ElementTreeBackground, node: ElementNode, drawn: DrawnNode): void {
	const drawnKeys = new Set(drawn.events.map(eventKey));
	for (const event of drawn.events) {
		if (!node.listening.has(eventKey(event))) {
			tree.unlisten(node, event);
		}
	}
	for (const [key, { event }] of node.listening) {
		if (!drawnKeys.has(key)) {
			tree.listen(node, event);
		}
	}
}

/** An attribute's value as JSON text, to compare with the first frame's; `null` for none. */
function valueText(name: string, value: AttributeValue): string | null {
	if (value === null) return absent(name);
	if (typeof value !== "object") return JSON.stringify(value);
	if ("json" in value) return value.json;
	// Equal to no value: the tree reports it as it leaves it out.
	return value.unsendable === "function" ? absent(name) : "";
}

/** The first frame's value as JSON text, to compare with the node's; `null` for none. */
function drawnText(name: string, { attributes }: DrawnNode): string | null {
	const value = attributes.get(name);
	if (value === undefined) return absent(name);
	return typeof value === "object" && value !== null ? value.json : JSON.stringify(value);
}

/** What an element without the attribute has: no value, or for `class` and `style` the empty text. */
function absent(name: string): string | null {
	return name === "class" || name === "style" ? '""' : null;
}

function idsUnder(node: DrawnNode, into: number[] = []): number[] {
	for (const child of node.children) {
		into.push(child.id);
		idsUnder(child, into);
	}
	return into;
}
