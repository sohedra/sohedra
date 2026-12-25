import type { Renderable } from "@opentui/core";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";
import type { Component, Snippet } from "svelte";

import { useRenderer } from "../app/context.ts";
import { targetNode } from "../elements/element-tree.ts";
import renderer from "../elements/renderer.ts";
import { effectPre, showSnippet } from "../elements/svelte-internal.ts";
import { createPortalMarks } from "../elements/tree-node.ts";
import type { TreeNode } from "../elements/tree-node.ts";
import { sohedraError } from "../shared/index.ts";

/** What `<Portal>` takes. */
export interface PortalProps {
	/**
	 * What the content goes in, after what is there: an element of the app, or any renderable, such as
	 * the root of a scrollback surface. Without this prop, it is the app's root, above everything the
	 * app drew. While it is null or undefined, as `bind:this` is before its element is there and once
	 * it is gone, the content waits off the screen.
	 */
	target?: OpenTUIElement | Renderable | null | undefined;
	children?: Snippet | undefined;
}

/**
 * Shows its content somewhere else, such as a dialog above the whole app. The content still belongs to
 * where it is written: it has its contexts, its `<svelte:boundary>` catches the errors, and it goes
 * when the portal does.
 *
 * ```svelte
 * <Portal>
 *   <box position="absolute" top={2} left={4} border>Saved</box>
 * </Portal>
 * ```
 *
 * When `target` changes, the content moves and keeps its state, its focus and what was typed. Only
 * between the screen and a scrollback surface, or two of them, and after content waited for a target,
 * are OpenTUI's objects made again: the components keep their state then, and an input its value only
 * if it is given one.
 */
export const Portal: Component<PortalProps> = (_anchor, props) => {
	const app = useRenderer();
	const { start, end } = createPortalMarks();
	const waiting = renderer.createFragment();
	renderer.insert(waiting, start, null);
	renderer.insert(waiting, end, null);

	// Keeps the content in the target.
	effectPre(() => {
		const target = "target" in props ? props.target : app.root;
		const parent = target === null || target === undefined ? waiting : targetNode(target);
		if (parent === null) throw sohedraError("portal_target", {});
		if (start.parent === parent) return;
		const content = renderer.createFragment();
		for (const node of nodesBetween(start, end)) {
			renderer.insert(content, node, null);
		}
		renderer.insert(parent, content, null);
	});
	// Takes the content away with the portal: to Svelte it is not in the part of the tree that goes.
	effectPre(() => () => {
		for (const node of nodesBetween(start, end)) {
			renderer.remove(node);
		}
	});
	showSnippet(end, () => props.children);
	return {};
};

/** `start`, `end` and their siblings between them. */
function nodesBetween(start: TreeNode, end: TreeNode): TreeNode[] {
	const nodes: TreeNode[] = [];
	for (let node: TreeNode | null = start; node !== null; node = node.nextSibling) {
		nodes.push(node);
		if (node === end) break;
	}
	return nodes;
}
