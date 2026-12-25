import { untrack } from "svelte";
import type { Renderer } from "svelte/renderer";

import { ANSWER_PREFIX, isCustomTag, sohedraError, warnOnce } from "../shared/index.ts";
import { duringWork, ElementNode } from "./element-node.ts";
import type { Handler, Listener } from "./element-node.ts";
import {
	listeningChanged,
	placed,
	removed,
	setOption,
	taken,
	textChanged,
} from "./element-tree.ts";
import type { Failure } from "./element-tree.ts";
import { kindOf } from "./kinds.ts";
import { afterUpdate, createClientRenderer, currentBoundary, throwIn } from "./svelte-internal.ts";
import { childrenChanged, isLeaving, TreeNode } from "./tree-node.ts";

export interface OpenTUINodes {
	fragment: TreeNode;
	element: ElementNode;
	text: TreeNode;
	comment: TreeNode;
}

/**
 * What every component calls to build its elements: compiled components import it by name.
 *
 * What may call listeners goes through `change`.
 */
const renderer: Renderer<OpenTUINodes> = createClientRenderer<OpenTUINodes>({
	createFragment: () => new TreeNode("fragment", ""),
	createElement(tag) {
		const kind = kindOf(tag);
		if (kind === undefined) {
			throw sohedraError(isCustomTag(tag) ? "unknown_custom_element" : "unknown_element", { tag });
		}
		return new ElementNode(tag, kind, { boundary: currentBoundary() });
	},
	createText: (text) => new TreeNode("text", text),
	createComment: (text) => new TreeNode("comment", text),

	getNodeType: (node) => node.kind,
	getText: (node) => node.text,
	setText(node, text) {
		const previous = node.text;
		node.text = text;
		if (node.kind === "text") {
			textChanged(node, previous);
			if (node.parent !== null) {
				childrenChanged(node.parent);
			}
		}
	},
	getFirstChild: (node) => pastPortals(node.firstChild),
	getLastChild: (node) => node.lastChild,
	getNextSibling: (node) => pastPortals(node.nextSibling),
	getParent: (node) => node.parent,

	getAttribute(element, name) {
		// Boundary: only text and numbers read back as they were written; Svelte asks for no others.
		const value = (element.attributes.get(name) ?? null) as string | number | null;
		return value === null ? null : String(value);
	},
	hasAttribute: (element, name) => element.attributes.has(name),
	setAttribute: (element, name, value) => change(() => setAttribute(element, name, value)),
	removeAttribute: (element, name) => change(() => setAttribute(element, name, undefined)),

	insert(parent, node, anchor) {
		// An {#each} takes the nodes of a new item over one by one, each with the next in its hand.
		const isWalk = node.kind !== "fragment" && node.nextSibling !== null;
		const first = node.kind === "fragment" ? node.firstChild : node;
		const last = node.kind === "fragment" ? node.lastChild : node;
		if (first === null || last === null) return;
		if (node.kind === "fragment") {
			for (let child = node.firstChild; child !== null; child = node.firstChild) {
				child.detach();
				child.insertInto(parent, anchor);
			}
		} else {
			// Inserted before itself, a node stays where it is.
			const next = anchor === node ? node.nextSibling : anchor;
			take(node, parent);
			node.insertInto(parent, next);
		}
		const failures = change(() => placed(first, last));
		if (failures.length === 0) return;
		if (isWalk) {
			// A boundary removes its content at once, and with it the nodes Svelte is about to insert.
			afterUpdate(() => report(failures));
		} else {
			report(failures);
		}
	},
	remove(node) {
		take(node, null);
		removed(node);
	},

	addEventListener(target, type, handler, options) {
		if (!(target instanceof ElementNode)) {
			otherTarget(target).add(type, handler, options);
			return;
		}
		listen(target, `on${type}`, handler, options);
	},
	removeEventListener(target, type, handler, options) {
		if (!(target instanceof ElementNode)) {
			otherTarget(target).remove(type, handler, options);
			return;
		}
		const name = `on${type}`;
		const listeners = target.listening.get(name)?.listeners ?? [];
		const listener = listeners.find((known) => known.handler === handler);
		if (listener !== undefined) {
			stopListening(target, name, listener);
		}
	},
});

export default renderer;

/**
 * Runs `run`, which changes OpenTUI's objects. It is untracked: Svelte refuses a change to state while
 * an {#each} inserts, and a listener may make one when an element takes focus there.
 */
function change<Result>(run: () => Result): Result {
	return untrack(() => duringWork(run));
}

/**
 * The first of `node` and the siblings after it that is not in a portal. Svelte empties an element by
 * a walk over its children, and the content of a portal into it is not the element's own.
 */
function pastPortals(node: TreeNode | null): TreeNode | null {
	let own = node;
	while (own !== null && own.portalEnd !== null) {
		own = own.portalEnd.nextSibling;
	}
	return own;
}

/** Takes a node out of its parent, and its objects out of its parent's, on its way to `to`. */
function take(node: TreeNode, to: TreeNode | null): void {
	const { parent, previousSibling: previous, nextSibling: next } = node;
	node.detach();
	change(() => taken(node, parent, { previous, next, isMoved: parent === to }));
}

function listen(element: ElementNode, name: string, handler: Handler, options: unknown): void {
	// Boundary: Svelte types the options as `any`; they are those of the DOM.
	const { once = false, signal } = (options ?? {}) as AddEventListenerOptions;
	if (signal?.aborted) return;
	const listener: Listener = {
		handler,
		run(this: unknown, ...args) {
			if (once) {
				stopListening(element, name, listener);
			}
			return handler.apply(this, args);
		},
	};
	addListener(element, name, listener);
	signal?.addEventListener("abort", () => stopListening(element, name, listener), { once: true });
}

function addListener(element: ElementNode, name: string, listener: Listener): void {
	const { events, answers } = element.elementKind;
	if (events !== null && !events.has(name) && !answers.has(name)) {
		throw sohedraError("unknown_event", {
			name,
			tag: element.tag,
			events: [...events].join(", "),
		});
	}
	const { listeners } = element.listen(name);
	listeners.push(listener);
	if (listeners.length === 1) {
		listeningChanged(element, name, true);
	}
}

function stopListening(element: ElementNode, name: string, listener: Listener): void {
	const listeners = element.listening.get(name)?.listeners ?? [];
	const index = listeners.indexOf(listener);
	if (index === -1) return;
	listeners.splice(index, 1);
	if (listeners.length === 0) {
		listeningChanged(element, name, false);
	}
}

function setAttribute(element: ElementNode, name: string, value: unknown): void {
	if (name === "class" || name === "style") {
		// The build refuses a written one; this one came in a spread, as an optional prop may.
		if (value !== undefined && value !== null) {
			warnOnce("no_css", { what: name });
		}
		return;
	}
	if (name.startsWith(ANSWER_PREFIX)) {
		setAnswer(element, name.slice(ANSWER_PREFIX.length), value ?? undefined);
	} else {
		setOption(element, name, value ?? undefined);
	}
}

/** The listener that an element has from an attribute, by the attribute's name. */
const fromAttributes = new WeakMap<ElementNode, Map<string, Listener>>();

/** Sets a callback whose result counts: an option by that name, or else a listener. */
function setAnswer(element: ElementNode, name: string, value: unknown): void {
	const own = fromAttributes.get(element) ?? new Map<string, Listener>();
	fromAttributes.set(element, own);
	const previous = own.get(name);
	if (typeof value !== "function" || element.elementKind.answers.has(name)) {
		if (previous !== undefined) {
			own.delete(name);
			stopListening(element, name, previous);
		}
		setOption(element, name, value);
		return;
	}
	// Boundary: what an `on…` attribute holds is called with what OpenTUI gives it.
	const handler = value as Handler;
	if (previous !== undefined) {
		previous.handler = handler;
		return;
	}
	const listener: Listener = {
		handler,
		// As Svelte runs a handler: what it reads is no dependency of what is being drawn.
		run(...args) {
			return untrack(() => listener.handler.apply(this, args));
		},
	};
	own.set(name, listener);
	addListener(element, name, listener);
}

/**
 * OpenTUI objects are made when the outermost block is inserted, which is after Svelte left the
 * boundaries inside it. So an element's error goes to the boundary it was made in from here.
 */
function report(failures: Failure[]): void {
	for (const { element, error } of failures) {
		// An earlier failure's boundary may have removed this one.
		if (isLeaving(element)) continue;
		// Svelte is still building this one's content, and handles what is thrown there itself.
		throwIn(element.boundary, error, { building: currentBoundary() });
	}
}

interface OtherTarget {
	add(type: string, handler: Handler, options: unknown): void;
	remove(type: string, handler: Handler, options: unknown): void;
}

/** What `on()` from `svelte/events` was given that is not an element. */
function otherTarget(target: unknown): OtherTarget {
	// Boundary: Svelte types every target as an element; an app may give it any other.
	const given = target as Partial<EventTarget & NodeJS.EventEmitter> | null;
	if (typeof given?.addEventListener === "function") {
		const eventTarget = given as EventTarget;
		return {
			add: (type, handler, options) =>
				eventTarget.addEventListener(type, handler, options as AddEventListenerOptions),
			remove: (type, handler, options) =>
				eventTarget.removeEventListener(type, handler, options as EventListenerOptions),
		};
	}
	if (typeof given?.on === "function" && typeof given.off === "function") {
		const emitter = given as NodeJS.EventEmitter;
		return {
			add: (type, handler) => void emitter.on(type, handler),
			remove: (type, handler) => void emitter.off(type, handler),
		};
	}
	throw sohedraError("not_an_event_target", {});
}
