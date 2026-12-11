// Svelte's custom renderer for OpenTUI: a tree of plain nodes beside Svelte, and the OpenTUI objects
// that follow it in the same process.
//
// A node gets its OpenTUI object only once it is attached under a node that has one, with the
// attributes and listeners it collected until then: a renderable needs its renderer's context when
// it is made, and Svelte makes an element before it knows where it goes.

import { isRenderable, setRenderableProp, TextNodeRenderable } from "@opentui/core";
import type { BaseRenderable, RenderContext, TextNodeRenderable as TextNode } from "@opentui/core";
import type { Renderer } from "svelte/renderer";

import { ELEMENTS, messageOf, ROOT, sohedraError } from "../shared/index.ts";
import { MAKERS } from "./make.ts";
import { OpenTUINode } from "./node.ts";
import type { EventSlot, Handler } from "./node.ts";
import { isBlank, regroup } from "./runs.ts";
import {
	disown,
	isInline,
	link,
	nextRealAnchor,
	own,
	realContainer,
	topReals,
	unlink,
} from "./tree.ts";

/** The renderer's nodes, as Svelte's renderer type takes them: one class for every kind. */
export interface OpenTUINodes {
	fragment: OpenTUINode;
	element: OpenTUINode;
	text: OpenTUINode;
	comment: OpenTUINode;
}

/** The renderer, with the root a component mounts into. */
export interface OpenTUIRenderer extends Renderer<OpenTUINodes> {
	/**
	 * An element node whose OpenTUI object is `target`, for `mount`'s `target`: what Svelte inserts
	 * under it goes into `target`. It holds elements and text, as a `<box>` does.
	 */
	rootOf(target: BaseRenderable): OpenTUINode;
}

/** The options OpenTUI reads only when it makes a renderable. */
const CONSTRUCTOR_ONLY: ReadonlySet<string> = new Set(["buffered", "enableLayout"]);

const warned = new Set<string>();

/**
 * Says once that text, or an inline element, is under an element that takes none. A warning, not
 * an error, as the web shows a page with such a mistake.
 */
function warnNoText(what: string, container: OpenTUINode): void {
	const message = messageOf("text_where_none", { what, parent: container.tag ?? "element" });
	if (warned.has(message)) return;
	warned.add(message);
	// OpenTUI shows the console in its own overlay, where a terminal app's warnings are read.
	console.warn(message);
}

/** An attribute's value as text: an object as its JSON, and as "" when it has none. */
function textOf(value: unknown): string {
	if (typeof value === "string") return value;
	if (typeof value === "number" || typeof value === "boolean" || typeof value === "bigint")
		return value.toString();
	try {
		return JSON.stringify(value) ?? "";
	} catch {
		return "";
	}
}

function contextOf(container: OpenTUINode): RenderContext | null {
	const real = container.renderable;
	return real && isRenderable(real) ? real.ctx : null;
}

/** Makes the renderer. One renderer serves every OpenTUI renderer an app mounts into. */
export function createOpenTUIRenderer(): OpenTUIRenderer {
	/**
	 * Gives `node`'s subtree its OpenTUI objects, now that it is attached under `container`: each
	 * element with the attributes and listeners it collected, and its children in it. The caller
	 * puts `node`'s own objects in place.
	 */
	function realize(node: OpenTUINode, container: OpenTUINode): void {
		if (node.renderable || node.kind === "comment") return;
		const holds = container.type!.content;
		if (node.kind === "fragment") {
			for (let child = node.first; child; child = child.next) realize(child, container);
			return;
		}
		if (node.kind === "text") {
			if (holds !== "elements") node.renderable = TextNodeRenderable.fromString(node.data ?? "");
			else if (!isBlank(node.data)) warnNoText(JSON.stringify(node.data!.trim()), container);
			return;
		}
		const type = node.type!;
		if (type.inline && holds === "elements") {
			warnNoText(`<${node.tag!}>`, container);
			return;
		}
		if (!type.inline && holds === "inline")
			throw sohedraError("block_in_text", { tag: node.tag!, parent: container.tag! });
		const real = MAKERS.get(node.tag!)!(contextOf(container), Object.fromEntries(node.attrs ?? []));
		node.renderable = real;
		own(real, node);
		// Again through the setter, as OpenTUI's React binding does: a constructor reads only some
		// options, and `focused` and the input events exist only as props.
		node.attrs?.forEach((value, key) => setRenderableProp(real, key, value, undefined));
		node.events?.forEach((slot, name) => setRenderableProp(real, name, slot.dispatch, undefined));
		fill(node);
	}

	/** Gives a new element's children their OpenTUI objects, and adds them to its own, in order. */
	function fill(element: OpenTUINode): void {
		const real = element.renderable!;
		const inline = element.type!.content === "inline";
		let inRun = false;
		for (let child = element.first; child; child = child.next) {
			realize(child, element);
			for (const top of topReals(child)) {
				if (isInline(top) === inline) real.add(top.renderable);
				else inRun = true;
			}
		}
		if (inRun) regroup(element);
	}

	/**
	 * Puts the OpenTUI objects of `node`, attached under `container`, in place. Text and inline
	 * elements under a container of runs go into the runs' `<text>`s.
	 */
	function place(node: OpenTUINode, container: OpenTUINode): void {
		const real = container.renderable!;
		const inline = container.type!.content === "inline";
		const anchor = nextRealAnchor(node, inline);
		let inRun = false;
		for (const top of topReals(node)) {
			if (isInline(top) !== inline) inRun = true;
			else if (anchor) real.insertBefore(top.renderable, anchor);
			else real.add(top.renderable);
		}
		// A block element can split a run, so a container with runs is grouped again.
		if (inRun || container.runs) regroup(container);
	}

	/** Takes `node` out of its parent, and its OpenTUI objects out of their container's. */
	function detach(node: OpenTUINode): void {
		if (!node.parent) return;
		const container = realContainer(node.parent);
		if (!container) {
			unlink(node);
			return;
		}
		const real = container.renderable!;
		const inline = container.type!.content === "inline";
		let inRun = false;
		for (const top of topReals(node)) {
			if (isInline(top) === inline) real.remove(top.renderable!);
			else inRun = true;
		}
		unlink(node);
		// A block element gone can join two runs.
		if (inRun || container.runs) regroup(container);
	}

	/** Lets go of a removed subtree: its OpenTUI objects for good, and its listeners. */
	function release(node: OpenTUINode): void {
		for (const top of topReals(node)) top.renderable!.destroyRecursively();
		forget(node);
	}

	function forget(node: OpenTUINode): void {
		for (let child = node.first; child; child = child.next) forget(child);
		if (node.renderable) disown(node.renderable);
		for (const run of node.runs ?? []) disown(run);
		node.renderable = null;
		node.runs = null;
		node.events = null;
	}

	function insert(parent: OpenTUINode, node: OpenTUINode, anchor: OpenTUINode | null): void {
		if (node.kind === "fragment") {
			// A fragment's children move, and the fragment is left empty, as in the DOM.
			for (let child = node.first; child;) {
				const next = child.next;
				insert(parent, child, anchor);
				child = next;
			}
			return;
		}
		detach(node);
		link(parent, node, anchor && anchor.parent === parent ? anchor : null);
		const container = realContainer(parent);
		if (!container) return;
		realize(node, container);
		place(node, container);
	}

	function remove(node: OpenTUINode): void {
		if (node.kind === "fragment") {
			for (let child = node.first; child;) {
				const next = child.next;
				remove(child);
				child = next;
			}
			return;
		}
		detach(node);
		release(node);
	}

	function setText(node: OpenTUINode, text: string): void {
		const was = node.data;
		node.data = text;
		const container = realContainer(node.parent);
		if (!node.renderable) {
			if (container?.type!.content === "elements" && !isBlank(text))
				warnNoText(JSON.stringify(text.trim()), container);
			return;
		}
		// Boundary: a text's OpenTUI object is a text node.
		(node.renderable as TextNode).children = [text];
		// A run that turns blank loses its `<text>`, and one that stops being blank gets one.
		if (container?.type!.content === "runs" && isBlank(was) !== isBlank(text)) regroup(container);
	}

	function setAttribute(element: OpenTUINode, key: string, value: unknown): void {
		const real = element.renderable;
		if (real && CONSTRUCTOR_ONLY.has(key))
			throw sohedraError("constructor_only_option", { name: key, tag: element.tag! });
		const prev = element.attrs?.get(key);
		if (value == null) {
			if (!element.attrs?.delete(key)) return;
		} else (element.attrs ??= new Map()).set(key, value);
		// OpenTUI restores an option's default when it is given `undefined`.
		if (real) setRenderableProp(real, key, value ?? undefined, prev);
	}

	function addEventListener(element: OpenTUINode, type: string, handler: Handler): void {
		const name = `on${type}`;
		const events = element.type!.events;
		if (!events.has(name))
			throw sohedraError("unknown_event", {
				name,
				tag: element.tag!,
				events: [...events].join(", "),
			});
		element.events ??= new Map();
		let slot = element.events.get(name);
		if (!slot) {
			const handlers: Handler[] = [];
			const made: EventSlot = {
				handlers,
				// Every argument goes through (a select's `onChange` has two), and the last handler's
				// result comes back (a code element's `onHighlight` answers with highlights).
				dispatch(...args) {
					let result: unknown;
					for (const listener of handlers.slice()) result = listener(...args);
					return result;
				},
			};
			element.events.set(name, made);
			if (element.renderable) setRenderableProp(element.renderable, name, made.dispatch, undefined);
			slot = made;
		}
		slot.handlers.push(handler);
	}

	function removeEventListener(element: OpenTUINode, type: string, handler: Handler): void {
		const name = `on${type}`;
		const slot = element.events?.get(name);
		if (!slot) return;
		const index = slot.handlers.indexOf(handler);
		if (index !== -1) slot.handlers.splice(index, 1);
		if (slot.handlers.length > 0) return;
		element.events!.delete(name);
		if (element.renderable) setRenderableProp(element.renderable, name, undefined, slot.dispatch);
	}

	return {
		rootOf(target) {
			const root = new OpenTUINode("element");
			root.tag = "root";
			root.type = ROOT;
			root.renderable = target;
			own(target, root);
			return root;
		},

		createFragment: () => new OpenTUINode("fragment"),
		createElement(name) {
			const type = ELEMENTS.get(name);
			if (!type) throw sohedraError("unknown_element", { tag: name });
			const node = new OpenTUINode("element");
			node.tag = name;
			node.type = type;
			return node;
		},
		createText(data) {
			const node = new OpenTUINode("text");
			node.data = data;
			return node;
		},
		createComment(data) {
			const node = new OpenTUINode("comment");
			node.data = data;
			return node;
		},
		getNodeType: (node) => node.kind,
		getText: (node) => node.data,
		getAttribute(element, name) {
			const value = element.attrs?.get(name);
			return value == null || typeof value === "function" ? null : textOf(value);
		},
		hasAttribute: (element, name) => element.attrs?.has(name) ?? false,
		setAttribute,
		removeAttribute: (element, name) => setAttribute(element, name, undefined),
		setText,
		getFirstChild: (node) => node.first,
		getLastChild: (node) => node.last,
		getNextSibling: (node) => node.next,
		getParent: (node) => node.parent,
		insert,
		remove,
		addEventListener,
		removeEventListener,
	};
}
