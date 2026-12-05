// Watching a collection's elements for a move: the web platform's order observer.
function commonAncestor(first: Element, last: Element): Element | null {
	let ancestor = first.parentElement;
	while (ancestor && !ancestor.contains(last)) {
		ancestor = ancestor.parentElement;
	}
	return ancestor;
}

function hasMovedNode(entries: MutationRecord[]): boolean {
	for (const entry of entries) {
		for (let i = 0; i < entry.removedNodes.length; i += 1) {
			if (entry.removedNodes[i]!.isConnected) {
				return true;
			}
		}
	}
	return false;
}

/**
 * Watches a collection's elements for a move without remounting (a keyed list reordering its
 * nodes): observes the common parents of adjacent elements and calls `moved` once a node was
 * removed and added back out of order, then stops. Returns the stop. The web platform's order
 * observer: a collection runs it while its store is connected.
 */
export function observeOrder(nodes: readonly Element[], moved: () => void): () => void {
	const observer = new MutationObserver((entries) => {
		// Additions and removals alone can't reorder the others: only a node removed and re-added.
		if (!hasMovedNode(entries)) {
			return;
		}
		let previous: Element | null = null;
		for (const node of nodes) {
			if (!node.isConnected) {
				continue;
			}
			if (previous && previous.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_PRECEDING) {
				observer.disconnect();
				moved();
				return;
			}
			previous = node;
		}
	});
	const roots = new Set<Element>();
	for (let i = 1; i < nodes.length; i += 1) {
		const root = commonAncestor(nodes[i - 1]!, nodes[i]!);
		if (root) {
			roots.add(root);
		}
	}
	roots.forEach((root) => observer.observe(root, { childList: true }));
	return () => observer.disconnect();
}
