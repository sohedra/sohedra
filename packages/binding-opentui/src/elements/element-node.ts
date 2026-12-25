import type { BaseRenderable, Renderable } from "@opentui/core";

import type { ElementKind } from "./kinds.ts";
import type { Boundary } from "./svelte-internal.ts";
import { compareNodes, isLive, TreeNode } from "./tree-node.ts";

export type Handler = (...args: unknown[]) => unknown;

/** A handler as it was given, and what is called for it. */
export interface Listener {
	handler: Handler;
	readonly run: Handler;
}

/** An event an element listens to: its listeners, and the one function OpenTUI calls for them. */
export interface Listening {
	readonly listeners: Listener[];
	readonly dispatch: Handler;
}

/** An element of the app. What an app may use of it is `OpenTUIElement` (types/elements.d.ts). */
export class ElementNode extends TreeNode {
	readonly tag: string;
	readonly elementKind: ElementKind;
	/** An app's target: its object was there before the app, and what is in it is on the screen. */
	readonly isRoot: boolean;
	/** The `<svelte:boundary>` it was made in. */
	readonly boundary: Boundary | null;
	/** The attributes Svelte set, each as last written. */
	readonly attributes: Map<string, unknown> = new Map();
	/** By the name of an option that holds options of a part, those OpenTUI was last given. */
	readonly givenParts: Map<string, object> = new Map();
	/** The selected index that is shown in place of the one given, for which there was no choice. */
	cutIndex: number | null = null;
	/** What the element listens to, by OpenTUI's name of the event (`onMouseDown`). */
	readonly listening: Map<string, Listening> = new Map();

	constructor(
		tag: string,
		kind: ElementKind,
		options: { isRoot?: boolean; boundary?: Boundary | null } = {},
	) {
		super("element", "");
		this.tag = tag;
		this.elementKind = kind;
		this.isRoot = options.isRoot ?? false;
		this.boundary = options.boundary ?? null;
		for (const name of kind.builtIn) {
			this.listen(name);
		}
	}

	/** What the element has of the event `name`, made if it does not listen yet. */
	listen(name: string): Listening {
		let listening = this.listening.get(name);
		if (listening === undefined) {
			// OpenTUI calls `onKeyDown` with another `this` than the renderable.
			const thisOf = (given: unknown): unknown => this.renderable ?? given;
			const listeners: Listener[] = [];
			listening = {
				listeners,
				dispatch(this: unknown, ...args) {
					let result: unknown;
					for (const { run } of listeners.slice()) {
						// One that only listens does not take the answer of another.
						result = run.apply(thisOf(this), args) ?? result;
					}
					return result;
				},
			};
			this.listening.set(name, listening);
		}
		return listening;
	}

	/** Focuses the element's renderable, if there is one now and it takes focus. */
	focus(): void {
		if (!isLive(this)) return;
		// Boundary: a text node, an inline element's object, has no `focus`.
		(this.renderable as { focus?(): void }).focus?.();
	}

	/** Takes focus from the element's renderable. */
	blur(): void {
		if (!isLive(this)) return;
		// Boundary: as in `focus`.
		(this.renderable as { blur?(): void }).blur?.();
	}

	/**
	 * Tree order: below 0 when this element comes first (an element comes before what is inside it),
	 * above 0 when `other` does. In separate trees, one in an app comes before one that is not;
	 * otherwise 0.
	 */
	compareOrder(other: ElementNode): number {
		return compareNodes(this, other, (a, b) => Number(isRoot(b)) - Number(isRoot(a)));
	}

	/** Whether `other` is this element or inside it; false for null. */
	contains(other: ElementNode | null | undefined): boolean {
		for (let node: TreeNode | null = other ?? null; node !== null; node = node.parent) {
			if (node === this) return true;
		}
		return false;
	}
}

function isRoot(node: TreeNode): boolean {
	return node instanceof ElementNode && node.isRoot;
}

/** The element each OpenTUI object stands for; for the anonymous text of a run, its container. */
export const owners: WeakMap<BaseRenderable, ElementNode> = new WeakMap();

/** Whether `node` is shown inside a text. */
function isInline(node: TreeNode): boolean {
	return node.kind === "text" || (node instanceof ElementNode && node.elementKind.inline);
}

export function isLiveBlock(node: TreeNode): node is TreeNode & { renderable: Renderable } {
	return isLive(node) && !isInline(node);
}
