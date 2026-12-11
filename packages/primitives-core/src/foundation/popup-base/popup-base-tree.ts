// The popup tree of nested popups: its nodes, the events the tree shares, and queries over its
// nodes. The platform creates the tree in the outermost popup Root and hands it to each nested
// popup's store; core never reads a context.

import { Emitter, type PlatformTypes } from "../kernel/index.js";
import type { PopupTreeEvents, PopupNode } from "./popup-base-types.js";

/**
 * Nested popups in one tree, so a parent knows its open children without asking the platform: a press
 * inside a portalled child isn't outside the parent, and Escape closes only the innermost.
 */
export class PopupTree<T extends PlatformTypes = PlatformTypes> {
	/** The nodes of the tree, in the order they joined. */
	readonly nodes: PopupNode<T>[] = [];
	/** The tree's events, which nested popups follow. */
	readonly events: Emitter<PopupTreeEvents<T>> = new Emitter<PopupTreeEvents<T>>();
	// The nodes a press inside a popup nested in them is passing through, until the next task.
	// Read when input arrives and never rendered, so not reactive.
	readonly #inside = new Set<string>();

	/** Adds a popup's node. */
	addNode(node: PopupNode<T>): void {
		this.nodes.push(node);
	}

	/** Removes a popup's node. */
	removeNode(node: PopupNode<T>): void {
		const index = this.nodes.indexOf(node);
		if (index !== -1) {
			this.nodes.splice(index, 1);
		}
	}

	/** The descendants of node `id`, depth first; only open ones (and their subtrees) by default. */
	children(
		id: string | undefined | null,
		{ onlyOpenChildren = true }: { readonly onlyOpenChildren?: boolean | undefined } = {},
	): PopupNode<T>[] {
		return getNodeChildren(this.nodes, id, onlyOpenChildren);
	}

	/** The ancestors of node `id`, nearest first. */
	ancestors(id: string | undefined | null): PopupNode<T>[] {
		return getNodeAncestors(this.nodes, id);
	}

	/** Whether a press from a popup nested in node `id` is passing through it. */
	isInside(id: string | undefined): boolean {
		return id !== undefined && this.#inside.has(id);
	}

	/** A press from a popup nested in node `id` is passing through it. */
	markInside = (id: string): void => {
		this.#inside.add(id);
	};

	/** No press from a nested popup is passing through node `id` any more. */
	clearInside = (id: string): void => {
		this.#inside.delete(id);
	};
}

/** The descendants of node `id`, depth first; with `onlyOpenChildren`, only open ones and theirs. */
function getNodeChildren<T extends PlatformTypes>(
	nodes: readonly PopupNode<T>[],
	id: string | undefined | null,
	onlyOpenChildren: boolean,
): PopupNode<T>[] {
	const directChildren = nodes.filter((node) => node.parentId === id);
	return directChildren.flatMap((child) => [
		...(!onlyOpenChildren || child.context?.open ? [child] : []),
		...getNodeChildren(nodes, child.id, onlyOpenChildren),
	]);
}

/** The ancestors of node `id`, nearest first. */
function getNodeAncestors<T extends PlatformTypes>(
	nodes: readonly PopupNode<T>[],
	id: string | undefined | null,
): PopupNode<T>[] {
	const ancestors: PopupNode<T>[] = [];
	let parentId = nodes.find((node) => node.id === id)?.parentId;
	while (parentId) {
		const current = nodes.find((node) => node.id === parentId);
		parentId = current?.parentId;
		if (current) {
			ancestors.push(current);
		}
	}
	return ancestors;
}
