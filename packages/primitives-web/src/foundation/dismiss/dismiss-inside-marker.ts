// The markers that tell a popup a press passed through a portal nested in it: a popup's Portal part
// attaches them, and the dismissal reads them.

import type { DismissPopupView } from "@sohedra/primitives-core/foundation/dismiss";
import { Timeout } from "@sohedra/primitives-core/foundation/kernel";
import type { PopupNode, PopupTree } from "@sohedra/primitives-core/foundation/popup-base";
import type { Attachment } from "svelte/attachments";

import { attachmentProps, type Props, webScheduler, type WebTypes } from "../kernel/index.js";

/** The events a press passes through, from its start to its click (and a touch's moves and end). */
export const PRESS_EVENTS = [
	"click",
	"mousedown",
	"pointerdown",
	"mouseup",
	"touchend",
	"touchmove",
] as const;

/**
 * Marks `nodes` in their tree as pressed inside on every press passing through the element, until
 * the next task.
 */
function attachInsideMarker(
	getNodes: () => { tree: PopupTree<WebTypes> | null; nodes: PopupNode<WebTypes>[] },
): Attachment<HTMLElement> {
	return (element) => {
		const clearTimeout = new Timeout(webScheduler);
		const mark = () => {
			const { tree, nodes } = getNodes();
			for (const node of nodes) {
				if (node.context) {
					tree?.markInside(node.id);
				}
			}
			clearTimeout.start(0, () => {
				for (const node of nodes) {
					if (node.context) {
						tree?.clearInside(node.id);
					}
				}
			});
		};
		// Native capture listeners, live as soon as the element is: `on` would add the pointer and
		// touch ones a microtask later.
		for (const type of PRESS_EVENTS) {
			element.addEventListener(type, mark, true);
		}
		return () => {
			for (const type of PRESS_EVENTS) {
				element.removeEventListener(type, mark, true);
			}
			clearTimeout.clear();
		};
	};
}

/**
 * For a popup's Portal element: a press anywhere in the portal marks the popup's ancestors in the
 * popup tree as pressed inside until the next task, since the portal moved the popup out of their
 * elements. The popup itself isn't marked: a press on its own backdrop still dismisses it.
 */
export function useAncestorsInsideMarker(store: DismissPopupView<WebTypes>): {
	readonly props: Props;
} {
	return {
		props: attachmentProps(
			attachInsideMarker(() => {
				const tree = store.tree;
				return { tree, nodes: tree ? tree.ancestors(store.nodeId) : [] };
			}),
		),
	};
}

/**
 * For the Portal element of a popup that isn't a node of a popup tree (a tooltip), or that starts
 * its own (an outermost preview card): a press in it is inside the enclosing popup `parentId` of
 * `tree` and that popup's ancestors.
 */
export function useEnclosingInsideMarker(
	tree: PopupTree<WebTypes> | null,
	parentId: string | null,
): { readonly props: Props } {
	return {
		props: attachmentProps(
			attachInsideMarker(() => {
				const parent = tree?.nodes.find((node) => node.id === parentId);
				return { tree, nodes: tree && parent ? [parent, ...tree.ancestors(parentId)] : [] };
			}),
		),
	};
}
