import { isRenderable, Renderable, TextNodeRenderable } from "@opentui/core";
import type { BaseRenderable, LineNumberRenderable } from "@opentui/core";

import { isBlank, sohedraError, warnOnce } from "../shared/index.ts";
import { duringWork, ElementNode, isLiveBlock, owners } from "./element-node.ts";
import type { Handler } from "./element-node.ts";
import { followedHook, followValue, PAINT_HOOKS, unfollowAll } from "./followed-state.ts";
import { partOptions, ROOT, writeOption, writtenValue } from "./kinds.ts";
import type { ElementKind } from "./kinds.ts";
import {
	arrangeRuns,
	insertObject,
	isBesideRun,
	isShownInRun,
	joinRun,
	leaveRun,
	placeBlocks,
} from "./loose-text.ts";
import { isLive, leaving, nearestLive, siblings } from "./tree-node.ts";
import type { TreeNode } from "./tree-node.ts";

/** An element whose OpenTUI object could not be made, or not with its options. */
export interface Failure {
	readonly element: ElementNode;
	readonly error: unknown;
}

/** The element `object` stands for; null for one that no element of an app has. */
export function elementFor(object: BaseRenderable): ElementNode | null {
	return owners.get(object) ?? null;
}

/** The element of `object`, a renderable an app is mounted into. */
export function rootOf(object: BaseRenderable): ElementNode {
	const known = owners.get(object);
	if (known?.renderable === object) return known;
	const root = new ElementNode("root", ROOT, { isRoot: true });
	root.renderable = object;
	owners.set(object, root);
	return root;
}

/** The element of `target`, an element or a renderable that an app gave; null for anything else. */
export function targetNode(target: unknown): ElementNode | null {
	if (target instanceof ElementNode) return target;
	return target instanceof Renderable ? rootOf(target) : null;
}

/** The last app in `root` has ended, so nothing is mounted there until `render` starts another. */
export function forgetRoot(root: ElementNode): void {
	if (root.isRoot && root.renderable !== null) {
		owners.delete(root.renderable);
	}
}

/** The element `node` is directly inside of, if its object is live. */
function liveContainer(node: TreeNode): ElementNode | null {
	return node.parent instanceof ElementNode && isLive(node.parent) ? node.parent : null;
}

/**
 * The nodes from `first` to `last`, siblings that Svelte just inserted, get their objects and their
 * place. An element that fails is left without an object, and returned.
 */
export function placed(first: TreeNode, last: TreeNode): Failure[] {
	const failures: Failure[] = [];
	const container = liveContainer(first);
	if (container === null) {
		// Svelte keeps these off the screen, and may forget them there without a `remove`.
		for (const node of siblings(first, last)) {
			if (isLive(node)) {
				removed(node);
			}
		}
		return failures;
	}
	for (const node of siblings(first, last)) {
		makeObjects(node, container, failures);
	}
	arrange(container, first, last);
	return failures;
}

/** OpenTUI can't move an object to another scene, as a scrollback surface is, so it is made again. */
function isInOtherScene(node: TreeNode, container: ElementNode): boolean {
	if (!isLiveBlock(node) || !isLiveBlock(container)) return false;
	return node.renderable.ctx.nativeScene !== container.renderable.ctx.nativeScene;
}

/**
 * Takes the objects of `node`, which was between two siblings in `from`, off the screen. When it is
 * only moved in `from`, OpenTUI moves a block element itself, without its `onRemove`.
 */
export function taken(
	node: TreeNode,
	from: TreeNode | null,
	{ isMoved, ...between }: { previous: TreeNode | null; next: TreeNode | null; isMoved: boolean },
): void {
	const { run } = node;
	node.run = null;
	if (!(from instanceof ElementNode) || !isLive(from) || node.kind === "comment") return;
	switch (from.elementKind.content) {
		case "inline":
			if (isLive(node)) {
				from.renderable.remove(node.renderable);
			}
			break;
		case "runs":
			if (isLiveBlock(node) && !isMoved) {
				from.renderable.remove(node.renderable);
			}
			if (leaveRun(node, run, between)) break;
			if (run === null && !isBesideRun(between.previous, between.next)) break;
			arrangeRuns(from, { ...between, inserted: null, gone: run });
			break;
		case "lines":
			showLines(from);
			break;
		case "none":
			break;
	}
}

/**
 * Svelte removed `node` for good. Svelte runs the cleanups after it removes the nodes, and a cleanup
 * may still read or blur the object, so that is destroyed once the current work ends.
 */
export function removed(node: TreeNode): void {
	if (leaving.size === 0) {
		queueMicrotask(destroyLeaving);
	}
	leaving.add(node);
}

/** Destroys the objects of what Svelte has removed, once its cleanups have run. */
export function destroyLeaving(): void {
	const nodes = [...leaving];
	leaving.clear();
	for (const node of nodes) {
		try {
			duringWork(() => destroyObjects(node));
		} catch (error) {
			// The other nodes and the next key still have their turn.
			queueMicrotask(() => {
				throw error;
			});
		}
	}
}

/** Our tree decides what is destroyed: a `<line-number>`'s second child is in no tree of OpenTUI. */
function destroyObjects(node: TreeNode): void {
	if (node instanceof ElementNode) {
		unfollowAll(node);
	}
	if (node.renderable !== null) {
		owners.delete(node.renderable);
	}
	if (node.run !== null) {
		owners.delete(node.run);
		node.run = null;
	}
	try {
		if (isLive(node)) {
			node.renderable.destroyRecursively();
		}
	} finally {
		for (let child = node.firstChild; child !== null; child = child.nextSibling) {
			destroyObjects(child);
		}
	}
}

export function textChanged(node: TreeNode, previous: string): void {
	const container = liveContainer(node);
	if (node.renderable instanceof TextNodeRenderable) {
		node.renderable.children = [node.text];
	} else if (container !== null) {
		warnTextUnseen(node, container);
	}
	if (container?.elementKind.content !== "runs" || isBlank(previous) === isBlank(node.text)) return;
	if (!isShownInRun(node)) {
		arrangeRuns(container, {
			previous: node.previousSibling,
			next: node.nextSibling,
			inserted: null,
			gone: null,
		});
	}
}

/** Sets an attribute of `element`; undefined takes it back. */
export function setOption(element: ElementNode, name: string, value: unknown): void {
	const { elementKind: kind, attributes, tag } = element;
	if (kind.own.has(name)) {
		warnOnce("own_option", { name, tag });
		return;
	}
	const previous = attributes.get(name);
	if (value === previous) return;
	if (isLive(element) && kind.fixed.has(name)) {
		throw sohedraError("constructor_only_option", { name, tag });
	}
	if (value === undefined) {
		attributes.delete(name);
	} else {
		attributes.set(name, value);
	}
	if (!isLive(element)) return;
	if (value === undefined && kind.remade.has(name)) {
		makeAgain(element);
		return;
	}
	if (kind.isCustom && !takes(element.renderable, kind, name)) {
		warnOnce("option_not_taken", { name, tag });
	}
	write(element, name, previous);
}

/** The element begins to listen to the event `name`, or stops. */
export function listeningChanged(element: ElementNode, name: string, isListening: boolean): void {
	const { dispatch } = element.listen(name);
	if (!isListening && !element.elementKind.builtIn.has(name)) {
		element.listening.delete(name);
	}
	const isAnswered = element.attributes.has(name);
	if (!isLive(element) || isAnswered || element.elementKind.builtIn.has(name)) return;
	if (isListening) {
		writeOption(element.renderable, name, dispatch, undefined);
	} else {
		writeOption(element.renderable, name, undefined, dispatch);
	}
}

/** Gives `node`, inside `container`, and all it holds the objects they don't have yet. */
function makeObjects(node: TreeNode, container: ElementNode, failures: Failure[]): void {
	leaving.delete(node);
	if (isInOtherScene(node, container)) {
		destroyObjects(node);
	}
	if (isLive(node)) return;
	const { content } = container.elementKind;
	if (node.kind === "text") {
		if (content === "runs" || content === "inline") {
			node.renderable = TextNodeRenderable.fromString(node.text);
		} else {
			warnTextUnseen(node, container);
		}
		return;
	}
	if (!(node instanceof ElementNode)) return;
	const { tag, elementKind: kind } = node;
	const parent = container.tag;
	if (kind.inline && (content === "none" || content === "lines")) {
		warnOnce("nothing_inside", { what: `<${tag}>`, parent });
		return;
	}
	try {
		if (!kind.inline && content === "inline") throw sohedraError("block_in_text", { tag, parent });
		if (content === "none") throw sohedraError("nothing_inside", { what: `<${tag}>`, parent });
		makeObject(node, container);
		for (let child = node.firstChild; child !== null; child = child.nextSibling) {
			makeObjects(child, node, failures);
		}
		finishObject(node);
	} catch (error) {
		// Without its object the element is not on the screen, so nothing else touches it.
		destroyObjects(node);
		node.renderable = null;
		nameElement(error, tag);
		failures.push({ element: node, error });
		return;
	}
	if (content === "lines" && !hasLines(node.renderable!)) {
		warnOnce("no_lines", { tag, parent });
	}
}

/** Objects are made late, so the stack of OpenTUI's error does not show which element it is. */
function nameElement(error: unknown, tag: string): void {
	if (error instanceof Error && !error.message.includes(`<${tag}>`)) {
		error.message = `<${tag}>: ${error.message}`;
	}
}

function makeObject(element: ElementNode, container: ElementNode): void {
	const { elementKind: kind, attributes, listening } = element;
	const options: Record<string, unknown> = {};
	for (const [name, { dispatch }] of listening) {
		if (!kind.emitted.has(name)) {
			options[name] = dispatch;
		}
	}
	// After the listeners: a callback given as an attribute answers, and a listener does not.
	for (const name of attributes.keys()) {
		if (!kind.late.has(name)) {
			options[name] = followedValue(element, name);
			if (kind.parts.has(name)) {
				element.givenParts.set(name, partOptions(kind.parts, options[name], undefined));
			}
		}
	}
	const parent = container.renderable;
	const object = kind.make(isRenderable(parent) ? parent.ctx : null, options);
	element.renderable = object;
	owners.set(object, element);
	warnUnknown(element, object);
	for (const [name, { dispatch }] of listening) {
		if (kind.emitted.has(name)) {
			writeOption(object, name, dispatch, undefined);
		}
	}
}

/** Puts the children's objects into the element's new one, then writes what comes after them. */
function finishObject(element: ElementNode, { isAgain = false } = {}): void {
	if (element.firstChild !== null) {
		arrange(element, element.firstChild, element.lastChild!);
	}
	for (const name of element.elementKind.late) {
		// One that is made again has the focus only if the last one had it.
		if (element.attributes.has(name) && !(isAgain && name === "focused")) {
			write(element, name);
		}
	}
}

/** Gives the element's object its option `name`, then those that OpenTUI works out from it. */
function write(element: ElementNode, name: string, previous?: unknown): void {
	writeAttribute(element, name, previous);
	for (const follower of element.elementKind.followers.get(name) ?? []) {
		writeAttribute(element, follower, element.attributes.get(follower));
	}
	const { selection } = element.elementKind;
	if (selection === null) return;
	if (name === "selectedIndex") {
		const shown = selection(element.renderable!);
		element.cutIndex = shown === element.attributes.get(name) ? null : shown;
	} else if (name === "options" && element.cutIndex === selection(element.renderable!)) {
		// The options it was meant for may come after it, as those of a `push` do.
		write(element, "selectedIndex");
	}
}

function writeAttribute(element: ElementNode, name: string, previous: unknown): void {
	const { elementKind: kind, listening, renderable } = element;
	let value = followedValue(element, name) ?? listening.get(name)?.dispatch;
	if (kind.parts.has(name)) {
		const previousParts = element.givenParts.get(name);
		element.givenParts.set(name, partOptions(kind.parts, value, undefined));
		value = partOptions(kind.parts, value, previousParts);
	}
	const write = kind.writers.get(name);
	if (write === undefined) {
		writeOption(renderable!, name, value, previous);
	} else {
		write(renderable!, value);
	}
	if (PAINT_HOOKS.has(name)) {
		// Boundary: only block elements have paint hooks. OpenTUI draws nothing for a new one.
		(renderable as Renderable).requestRender();
	}
}

/** What the option `name` holds: it is written again when state in it changes. */
function followedValue(element: ElementNode, name: string): unknown {
	const { elementKind: kind, attributes } = element;
	const value = writtenValue(kind, name, attributes);
	if (PAINT_HOOKS.has(name) && typeof value === "function") {
		// Boundary: OpenTUI calls it, with what it gives every paint hook.
		return followedHook(element, name, value as Handler);
	}
	return followValue(element, name, value, () => write(element, name, value));
}

/** Makes the object of an element without blocks inside once more, in the same place. */
function makeAgain(element: ElementNode): void {
	// Boundary: the kinds that are made again are block elements.
	const before = element.renderable as Renderable;
	const container = liveContainer(element);
	if (container === null) return;
	const { focused } = before;
	const { selection } = element.elementKind;
	const selected = selection?.(before);
	makeObject(element, container);
	finishObject(element, { isAgain: true });
	if (selected !== undefined) {
		// What the user has moved to since `selectedIndex` was given.
		writeOption(element.renderable!, "selectedIndex", selected, undefined);
	}
	// A `<line-number>` refuses to give up its child, and `arrange` puts the new one in its place.
	if (container.elementKind.content !== "lines") {
		container.renderable!.remove(before);
	}
	arrange(container, element, element);
	owners.delete(before);
	duringWork(() => {
		before.destroyRecursively();
		if (focused) {
			(element.renderable as Renderable).focus();
		}
	}, "remake");
}

/** Puts the objects of the children from `first` to `last` in place in `container`'s. */
function arrange(container: ElementNode, first: TreeNode, last: TreeNode): void {
	switch (container.elementKind.content) {
		case "inline": {
			const next = nearestLive(last, "nextSibling")?.renderable ?? null;
			for (const node of siblings(first, last)) {
				if (isLive(node)) {
					insertObject(container.renderable!, node.renderable, next);
				}
			}
			break;
		}
		case "runs":
			if (joinRun(first, last) || placeBlocks(container, first, last)) break;
			arrangeRuns(container, {
				previous: first.previousSibling,
				next: last.nextSibling,
				inserted: first,
				gone: null,
			});
			break;
		case "lines":
			showLines(container);
			break;
		case "none":
			break;
	}
}

/** `container` shows its first child that has lines. OpenTUI takes a new one only once it is empty. */
function showLines(container: ElementNode): void {
	// Boundary: an element that shows lines is OpenTUI's line-number, or extends it.
	const object = container.renderable as LineNumberRenderable;
	let wanted: Renderable | null = null;
	for (let child = container.firstChild; child !== null && wanted === null;) {
		wanted = isLiveBlock(child) && hasLines(child.renderable) ? child.renderable : null;
		child = child.nextSibling;
	}
	const shown = object.getChildren().at(-1) ?? null;
	if (shown === wanted) return;
	object.clearTarget();
	if (wanted !== null) {
		object.add(wanted);
	}
	// OpenTUI hides the line numbers of the child it has, so a new one needs it again.
	if (container.attributes.has("showLineNumbers")) {
		write(container, "showLineNumbers");
	}
}

function hasLines(object: BaseRenderable): boolean {
	return "lineInfo" in object;
}

function warnTextUnseen(node: TreeNode, container: ElementNode): void {
	if (isBlank(node.text)) return;
	const what = JSON.stringify(node.text.trim());
	warnOnce("nothing_inside", { what, parent: container.tag });
}

/** Whether the option `name` reaches `object` when it changes. */
function takes(object: BaseRenderable, kind: ElementKind, name: string): boolean {
	return name in object || kind.writers.has(name) || kind.late.has(name);
}

/** The types can't refuse `flexdirection`: Svelte's language tools write every option that way. */
function warnUnknown(element: ElementNode, object: BaseRenderable): void {
	if (process.env["NODE_ENV"] === "production") return;
	const { tag, attributes, elementKind: kind } = element;
	for (const name of attributes.keys()) {
		// No option has a hyphen, so `data-name` is a note of the app's own.
		if (name.includes("-") || takes(object, kind, name)) continue;
		for (let type: object | null = object; type !== null; type = Object.getPrototypeOf(type)) {
			const known = Object.getOwnPropertyNames(type).find((own) => own.toLowerCase() === name);
			if (known !== undefined) {
				warnOnce("option_case", { name, known, tag });
				break;
			}
			if (Object.getPrototypeOf(type) === null && !kind.isCustom && !kind.fixed.has(name)) {
				warnOnce("unknown_option", { name, tag });
			}
		}
	}
}
