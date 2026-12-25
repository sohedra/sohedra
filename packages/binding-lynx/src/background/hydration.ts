import { eventKey } from "../shared/elements/events.ts";
import { rowKeyOf } from "../shared/elements/list.ts";
import { isTextElement } from "../shared/elements/tags.ts";
import { readMarkup, readRow } from "../shared/markup.ts";
import type { DrawnNode } from "../shared/markup.ts";
import type { AttributeValue } from "./elements/attributes.ts";
import { ElementNode } from "./elements/element-node.ts";
import type { ElementTreeBackground } from "./elements/element-tree.ts";
import type { Row } from "./elements/list.ts";
import type { TreeNode } from "./elements/tree-node.ts";

/**
 * Makes the first frame's elements the background's own. `markup` is what the main thread drew; its
 * reader gives the ids here that it gave there. What both threads wrote alike is kept and sends
 * nothing; a value that differs is set, and children that differ are inserted and removed. What a
 * list's rows hold is matched when the tree needs it.
 */
export function hydrate(tree: ElementTreeBackground, markup: string): void {
	const { root, nextId } = readMarkup(markup);
	tree.hydration.hydrate(() => {
		tree.startIdsAt(nextId);
		takeChildren(tree, tree.root, root.children);
	});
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
		tree.adopt(node, match.id, parent);
	}
	// From the last, so that the tree finds the sibling each goes before at once.
	for (const child of children.reverse()) {
		if (!matches.has(child)) {
			tree.create(child, parent);
		}
	}
	for (const [node, match] of matches) {
		if (node instanceof ElementNode) {
			takeAttributes(tree, node, match);
			takeEvents(tree, node, match);
			if (parent.tag === "list") {
				tree.hydration.matchLater(node, match.unread.length, () => {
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
	tree.inputTexts.drawn(node, drawn.attributes);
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

/** How long the tree matches rows of the first frame before it lets events in: half a frame. */
const MATCHING_TURN_MS = 8;

/** What a row of the first frame holds, before its nodes are matched with it. */
interface UnmatchedRow {
	readonly node: TreeNode;
	/** The ids the main thread may have given in the row end here. */
	readonly lastId: number;
	match(): void;
}

/**
 * The first frame's part of the background's tree: what code asked while the tree waits for the
 * frame, and the rows of the frame whose nodes aren't matched yet.
 */
export class Hydration {
	private readonly tree: ElementTreeBackground;
	/** The rows whose nodes are in the tree without ids, until something needs them. */
	private readonly unmatched = new Map<Row, UnmatchedRow>();
	/** What code asked while the tree waits for the first frame; `null` when it doesn't wait. */
	private held: (() => void)[] | null = null;

	constructor(tree: ElementTreeBackground) {
		this.tree = tree;
	}

	/** Whether a first frame is on screen that the tree hasn't hydrated: no node has an id yet. */
	get waits(): boolean {
		return this.held !== null;
	}

	/** Called before the app mounts behind a first frame: the tree writes no ops until `hydrate`. */
	waitForFirstFrame(): void {
		this.held = [];
	}

	/** The run ended before its first frame came: the next one writes its ops as it mounts the app. */
	stopWaiting(): void {
		this.held = null;
	}

	/**
	 * Makes the first frame the tree's: `match` adopts, adds and removes nodes until the main
	 * thread's elements are the app's. Then what code asked meanwhile goes out.
	 */
	hydrate(match: () => void): void {
		const held = this.held ?? [];
		this.held = null;
		match();
		for (const send of held) {
			send();
		}
	}

	/**
	 * Leaves what the row `node` holds, which the first frame gave at most `size` ids, for `match` to
	 * adopt, add and remove: when the row is on screen, when something in it changes or is asked, or
	 * when the page is idle.
	 */
	matchLater(node: TreeNode, size: number, match: () => void): void {
		const { row } = node;
		if (row === null) return;
		this.unmatched.set(row, { node, lastId: row.id + size, match });
		setTree(node, this.tree, row);
	}

	get hasRowsToMatch(): boolean {
		return this.unmatched.size > 0;
	}

	matchNextRow(): void {
		for (const row of this.unmatched.keys()) {
			this.matchRow(row);
			return;
		}
	}

	/**
	 * Matches the first frame's rows nobody has seen yet, in turns with events between them. `later`
	 * runs a turn once what waits now has run, and reports what the turn throws.
	 */
	matchRowsWhenIdle(later: (turn: () => void) => void): void {
		if (!this.hasRowsToMatch) return;
		later(() => {
			const end = Date.now() + MATCHING_TURN_MS;
			try {
				while (this.hasRowsToMatch && Date.now() < end) {
					this.matchNextRow();
				}
			} finally {
				// Also after a row that threw: the rest still wait.
				this.matchRowsWhenIdle(later);
			}
		});
	}

	/** Matches the rows `ids`, which are on screen; those matched or gone by now are left. */
	matchRows(ids: readonly number[]): void {
		for (const id of ids) {
			this.matchRow(this.tree.find(id)?.row ?? null);
		}
	}

	/** Matches the rows whose ids of the first frame `id` is one of. */
	matchRowsWith(id: number): void {
		// Matching a row adds those of the lists in it, which this then comes to.
		for (const [row, { lastId }] of this.unmatched) {
			if (id > row.id && id <= lastId) {
				this.matchRow(row);
			}
		}
	}

	/** The row left the page. */
	forget(row: Row): void {
		this.unmatched.delete(row);
	}

	/** Runs `send` now, or once the first frame the tree waits for is the tree's. */
	whenReady(send: () => void): void {
		if (this.held === null) {
			send();
		} else {
			this.held.push(send);
		}
	}

	/** Whether what `node` holds is in the tree without ids. */
	isUnmatched(node: TreeNode | null): boolean {
		const row = node?.row ?? null;
		return row !== null && this.unmatched.has(row);
	}

	/**
	 * Matches the row `node` is in when `node` has no id for that: then its element gets all that
	 * `node` has now. Whether it did.
	 */
	matchAround(node: TreeNode): boolean {
		if (node.tree !== this.tree || node.elementId !== 0) return false;
		while (node.elementId === 0 && this.isUnmatched(node)) {
			this.matchRow(node.row);
		}
		return true;
	}

	/** Matches what `parent` holds. In a list in a row, that is after the row around the list. */
	matchContents(parent: TreeNode | null): void {
		while (parent !== null && this.isUnmatched(parent)) {
			this.matchRow(parent.row);
		}
	}

	/** Matches `row` and the rows of every list in it. */
	matchAllIn(row: Row): void {
		// Matching a row adds those of the lists in it, which this then comes to.
		for (const each of this.unmatched.keys()) {
			if (isIn(each, row)) {
				this.matchRow(each);
			}
		}
	}

	private matchRow(row: Row | null): void {
		if (row === null) return;
		const unmatched = this.unmatched.get(row);
		if (unmatched === undefined) return;
		this.unmatched.delete(row);
		setTree(unmatched.node, undefined, null);
		unmatched.match();
	}
}

/** Sets the tree and the row of what `node` holds. */
function setTree(node: TreeNode, tree: ElementTreeBackground | undefined, row: Row | null): void {
	for (let child = node.firstChild; child !== null; child = child.nextSibling) {
		child.tree = tree;
		child.row = row;
		setTree(child, tree, row);
	}
}

/** Whether `row` is `outer`, or in a list in it. */
function isIn(row: Row, outer: Row): boolean {
	return row === outer || (row.outer !== null && isIn(row.outer, outer));
}
