// A node of the renderer's tree. Svelte walks this tree (first child, next sibling, parent), so the
// walk never reaches OpenTUI. Elements and text get an OpenTUI object once they are attached under
// a node that has one; fragments and comments exist only here, as Svelte's anchors.

import type { BaseRenderable, Renderable, TextRenderable } from "@opentui/core";

import type { ElementInfo } from "../shared/index.ts";
import { compareNodes, containsNode } from "./tree.ts";

/** What a node is, in Svelte's renderer's words. */
export type NodeKind = "fragment" | "element" | "text" | "comment";

/** A listener of an event, as Svelte gives it. */
export type Handler = (...args: unknown[]) => unknown;

/** The listeners of one event, and the one function OpenTUI calls for them. */
export interface EventSlot {
	handlers: Handler[];
	dispatch: Handler;
}

/** One node of the tree; an attachment gets an element's. */
export class OpenTUINode {
	readonly kind: NodeKind;
	/** An element's tag. */
	tag: string | null = null;
	/** What an element is and what it holds; null for any other node. */
	type: ElementInfo | null = null;
	/** A text's or a comment's text. */
	data: string | null = null;
	/** An element's attributes, each as last written. */
	attrs: Map<string, unknown> | null = null;
	parent: OpenTUINode | null = null;
	// Children as a linked list, as in the DOM: an insert, a removal and a sibling stay O(1) however
	// many siblings there are.
	first: OpenTUINode | null = null;
	last: OpenTUINode | null = null;
	prev: OpenTUINode | null = null;
	next: OpenTUINode | null = null;
	/**
	 * The OpenTUI object: a renderable for an element, a text node for a text or an inline element.
	 * Null until the node is attached under one that has one.
	 */
	renderable: BaseRenderable | null = null;
	/** For an element that takes text: the anonymous `<text>` of each run of its text, in order. */
	runs: TextRenderable[] | null = null;
	/** The listeners by OpenTUI's name of the event (`onMouseDown`). */
	events: Map<string, EventSlot> | null = null;

	constructor(kind: NodeKind) {
		this.kind = kind;
	}

	/** Focuses the element's renderable; does nothing until it has one, or if it takes no focus. */
	focus(): void {
		// Boundary: text and inline nodes have no `focus`; a renderable that takes none ignores it.
		(this.renderable as Partial<Renderable> | null)?.focus?.();
	}

	/** Takes focus from the element's renderable. */
	blur(): void {
		// Boundary: as in `focus`.
		(this.renderable as Partial<Renderable> | null)?.blur?.();
	}

	/**
	 * Tree order: below 0 when this node comes first (a node comes before what is inside it), above
	 * 0 when `other` does. In separate trees, one in an app comes before one that is not (removed,
	 * or not inserted yet); otherwise 0.
	 */
	compareOrder(other: OpenTUINode): number {
		return other === this ? 0 : compareNodes(this, other);
	}

	/** Whether `other` is this node or inside it; false for null. */
	contains(other: OpenTUINode | null | undefined): boolean {
		return other != null && containsNode(this, other);
	}
}
