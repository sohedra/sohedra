import type { AttributeKind } from "../../shared/elements/attributes.ts";
import {
	attributeKind,
	attributeText,
	isForMainThread,
	mainThreadEvent,
	writeAttribute,
} from "../../shared/elements/attributes.ts";
import type { LynxEvent } from "../../shared/elements/events.ts";
import { isGesturesJson } from "../../shared/elements/gestures.ts";
import { rowKey } from "../../shared/elements/list.ts";
import { isInput, isTextElement } from "../../shared/elements/tags.ts";
import { UidRuns } from "../../shared/elements/uids.ts";
import type { BackgroundFunction, RefHandle } from "../../shared/main-thread-function.ts";
import { isRefJson } from "../../shared/main-thread-function.ts";
import type { UidsMessage } from "../../shared/messages/messages.ts";
import { Op, ROOT_ID, writeOp } from "../../shared/messages/ops.ts";
import type { Operands, StyleProperties } from "../../shared/messages/ops.ts";
import type { Call } from "../../shared/messages/waiting-calls.ts";
import { Hydration } from "../hydration.ts";
import { isFunction, isUnsendable } from "./attributes.ts";
import type { AttributeValue } from "./attributes.ts";
import { ElementNode } from "./element-node.ts";
import { InputTexts } from "./inputs.ts";
import { RowOpsWriter } from "./list.ts";
import type { Row } from "./list.ts";
import type { TreeNode } from "./tree-node.ts";
import type { Warnings } from "./warnings.ts";

export interface ElementTreeBackgroundDeps {
	/** The ops the page sends next, which each op is added to. */
	ops(): unknown[];
	/** A call of the main thread, whose id an op carries. */
	call(): Call;
	/** The element `id` has these for the main thread as its attribute `name`, in place of what it had. */
	keep(id: number, name: string, sent: readonly BackgroundFunction[]): void;
	/** The element `id` left the page with what it had for the main thread. */
	forget(id: number): void;
	/** A value for the main thread has these refs. */
	observe(refs: readonly RefHandle[]): void;
	/** Tells of what the app wrote that Lynx ignores; `null` in production. */
	readonly warnings: Warnings | null;
	/** Something the app wrote can't go on the page: it was left out, the rest of the patch goes. */
	report(error: Error): void;
}

/**
 * The page's elements on the background: the root the app mounts into, the ids, and the ops that
 * keep the main thread's element trees in step. A node gets a Lynx element when it first goes under
 * a node that has one, and keeps it until Svelte removes it.
 */
export class ElementTreeBackground {
	private readonly deps: ElementTreeBackgroundDeps;
	readonly root: ElementNode;
	private nextId = ROOT_ID + 1;
	private readonly rowOps = new RowOpsWriter();
	/** The elements that have a Lynx element, by id: the main thread answers queries with ids. */
	private readonly elements = new Map<number, ElementNode>();
	/** Lynx's numbers for the elements, as the main thread told. */
	private uids = new UidRuns();
	/** The text of each input as the background last had it. */
	readonly inputTexts: InputTexts = new InputTexts();
	/** How many animations code started. */
	private animations = 0;
	/** The first frame's part: what the tree waits for, and its rows that aren't matched yet. */
	readonly hydration: Hydration;

	constructor(deps: ElementTreeBackgroundDeps) {
		this.deps = deps;
		this.root = new ElementNode("page");
		this.root.tree = this;
		this.root.elementId = ROOT_ID;
		this.elements.set(ROOT_ID, this.root);
		this.hydration = new Hydration(this);
	}

	/** The element whose Lynx element has the id, while it is on the page. */
	element(id: number): ElementNode | undefined {
		if (!this.elements.has(id)) {
			this.hydration.matchRowsWith(id);
		}
		return this.elements.get(id);
	}

	/** The main thread told of Lynx's numbers for its new elements. */
	toldUids({ runs, all }: UidsMessage): void {
		if (all === true) {
			this.uids = new UidRuns();
		}
		this.uids.addRuns(runs);
	}

	/** The element that Lynx's number `uid` names, while it is on the page. */
	elementByUid(uid: number): ElementNode | undefined {
		const id = this.uids.idOf(uid);
		return id === undefined ? undefined : this.element(id);
	}

	/** The element with the id, when it has one now. */
	find(id: number): ElementNode | undefined {
		return this.elements.get(id);
	}

	/**
	 * `node` went under its parent from `from`. Its Lynx element leaves `from`'s, and goes under the
	 * parent's when the parent has one; a node that leaves for a parent without one keeps its element.
	 * One that goes to another row gets a new element, as rows are made apart.
	 */
	placed(node: TreeNode, from: TreeNode | null): void {
		if (this.hydration.waits) return;
		const parent = node.parent;
		const isMatchedWithParent = this.hydration.isUnmatched(parent);
		if (isMatchedWithParent || this.hydration.isUnmatched(from)) {
			this.removed(node, from);
			this.hydration.matchContents(parent);
			if (isMatchedWithParent) return;
		}
		if (node.tree === this && from?.tree === this) {
			this.writeFor(from, Op.Remove, node.elementId);
		}
		if (parent?.tree !== this) return;
		if (node.tree === this && this.staysInRow(node, parent)) {
			this.writeInsert(node, parent, this.idAfter(node));
		} else {
			this.release(node);
			this.create(node, parent);
		}
		this.deps.warnings?.crowdedScrollView(parent);
	}

	/** Svelte removed `node` from `from`: its Lynx element and every one under it are released. */
	removed(node: TreeNode, from: TreeNode | null): void {
		if (this.hydration.waits) return;
		if (from?.tree === this && node.elementId !== 0) {
			this.writeFor(from, Op.Remove, node.elementId);
		}
		this.release(node);
		this.hydration.matchContents(from);
	}

	/** `node`'s text changed; it is in this tree, or its parent is. */
	textChanged(node: TreeNode): void {
		if (this.hydration.waits || this.hydration.matchAround(node)) return;
		if (node.tree === this) {
			this.writeFor(node, Op.SetText, node.text);
		} else if (node.parent !== null) {
			this.deps.warnings?.misplacedText(node, node.parent);
		}
	}

	/** Gives `node` and what it holds Lynx elements under `parent`'s. */
	create(node: TreeNode, parent: TreeNode): void {
		if (!this.enter(node, parent)) return;
		this.writeNode(node);
		this.writeInsert(node, parent, this.idAfter(node));
	}

	/**
	 * Gives `node`, and what it holds, the ids of their Lynx elements, and tells the app of what Lynx
	 * ignores in them. Whether `node` gets one.
	 */
	private enter(node: TreeNode, parent: TreeNode): boolean {
		if (!(node instanceof ElementNode)) {
			if (node.kind !== "text") return false;
			if (!isTextElement(parent.tag)) {
				this.deps.warnings?.misplacedText(node, parent);
				return false;
			}
			this.assignId(node, this.nextId++, parent);
			return true;
		}
		if (parent.tag === "list" && !this.canBeRow(node, parent)) return false;
		this.assignId(node, this.nextId++, parent);
		this.tellOf(node);
		for (let child = node.firstChild; child !== null; child = child.nextSibling) {
			this.enter(child, node);
		}
		this.deps.warnings?.crowdedScrollView(node);
		return true;
	}

	/** Writes the ops that make `node`'s Lynx element with all it has and holds, to be put in place after. */
	private writeNode(node: TreeNode): void {
		if (!(node instanceof ElementNode)) {
			this.writeFor(node, Op.CreateText, node.text);
			return;
		}
		this.writeFor(node, Op.CreateElement, node.tag);
		for (const [name, value] of node.attributes) {
			this.writeAttribute(node, name, value, this.kindOf(node, name));
		}
		if (isInput(node.tag)) {
			const text = this.inputTexts.first(node);
			if (text !== "") {
				this.writeFor(node, Op.SetFirstValue, text);
			}
		}
		this.writeInlineStyles(node);
		for (const { event } of node.listening.values()) {
			this.listen(node, event);
		}
		if (node.isHeld) {
			this.writeFor(node, Op.Hold);
		}
		for (let child = node.firstChild; child !== null; child = child.nextSibling) {
			if (child.elementId !== 0) {
				this.writeNode(child);
				this.writeInsert(child, node, 0);
			}
		}
	}

	private writeInsert(node: TreeNode, parent: TreeNode, beforeId: number): void {
		this.writeFor(parent, Op.Insert, node.elementId, beforeId);
	}

	/** The id of the next sibling with a Lynx element, which `node`'s goes before; 0 for none. */
	private idAfter(node: TreeNode): number {
		for (let sibling = node.nextSibling; sibling !== null; sibling = sibling.nextSibling) {
			if (sibling.tree === this) return sibling.elementId;
		}
		return 0;
	}

	private assignId(node: TreeNode, id: number, parent: TreeNode): void {
		node.tree = this;
		node.elementId = id;
		if (parent.tag === "list") {
			node.row = { id, listId: parent.elementId, outer: parent.row };
		} else {
			node.row = parent.row;
		}
		if (node instanceof ElementNode) {
			this.elements.set(node.elementId, node);
		}
	}

	/** Writes the rows `ids` whole, which the main thread asked for; one that left meanwhile isn't. */
	writeRows(ids: readonly number[]): void {
		for (const id of ids) {
			const node = this.elements.get(id);
			const row = node === undefined ? null : ownRow(node);
			if (node !== undefined && row !== null) {
				this.hydration.matchAllIn(row);
				this.rowOps.writeWhole(row, this.deps.ops(), () => this.writeNode(node));
			}
		}
	}

	/** Whether `node` shows in `list`; the app is told why when it doesn't. */
	private canBeRow(node: ElementNode, list: TreeNode): boolean {
		if (node.tag !== "list-item") {
			this.deps.warnings?.notARow(node);
			return false;
		}
		if (rowKey(node.attributes.get("item-key")) === null) {
			this.deps.warnings?.rowWithoutKey(node, list);
			return false;
		}
		return true;
	}

	/**
	 * Lynx knows a row by its key, and may ask for the new key's elements while it still has the old
	 * one's. So a row with another key is another row.
	 */
	private rowKeyChanged(node: ElementNode, list: TreeNode): void {
		if (node.tree === this) {
			this.writeFor(list, Op.Remove, node.elementId);
			this.release(node);
		}
		if (list.tree === this) {
			this.create(node, list);
		}
	}

	/** Whether `node`, which has a Lynx element, is in the row it would be in under `parent`. */
	private staysInRow(node: TreeNode, parent: TreeNode): boolean {
		if (parent.tag !== "list") return node.row === parent.row;
		return ownRow(node)?.listId === parent.elementId;
	}

	/** An attribute of `node`, which is in this tree or its parent is, changed; `null` removes it. */
	attributeChanged(node: ElementNode, name: string, value: AttributeValue): void {
		if (this.hydration.matchAround(node)) return;
		if (name === "item-key" && node.parent?.tag === "list") {
			this.rowKeyChanged(node, node.parent);
		} else if (node.tree === this) {
			const kind = this.kindOf(node, name);
			this.tellOfAttribute(node, name, value, kind);
			// A field's `default-value` is only for its start.
			if (name === "value" && isInput(node.tag)) {
				this.writeValue(node, attributeText(value) ?? "");
			} else {
				this.writeAttribute(node, name, value, kind);
			}
		}
	}

	/** What the attribute `name` means on `node`, which has its Lynx element's id. */
	private kindOf(node: ElementNode, name: string): AttributeKind {
		return attributeKind(name, node.tag, ownRow(node) !== null);
	}

	/** Writes the op of the attribute's `kind`. A value that can't cross is left out alone. */
	private writeAttribute(
		node: ElementNode,
		name: string,
		value: AttributeValue,
		kind: AttributeKind,
	): void {
		if (isForMainThread(name)) {
			const own = typeof value === "object" && value !== null && "sent" in value ? value : null;
			this.deps.observe(own?.refs ?? []);
			this.deps.keep(node.elementId, name, own?.sent ?? []);
		}
		if (isUnsendable(value)) return;
		// No op comes of these: asking for the row's ops would send an empty op.
		if (kind === "field-text" || kind === "unused") return;
		if (kind === "main-thread-event" && mainThreadEvent(name) === null) return;
		// Lynx reads a row's own attributes from its list, so they go outside the row's ops.
		const row = kind === "row" ? (node.row?.outer ?? null) : node.row;
		const ops = this.rowOps.opsFor(row, this.deps.ops());
		writeAttribute(ops, node.elementId, kind, name, value);
	}

	/**
	 * Tells the app of what Lynx ignores in `node`'s attributes and events, as it gets its Lynx
	 * element. The first frame `drew` an element that is adopted: its hydration writes what differs
	 * and tells of that, so here only what both threads left out alike is told.
	 */
	private tellOf(node: ElementNode, drew = false): void {
		for (const [name, value] of node.attributes) {
			const kind = this.kindOf(node, name);
			if (!drew || isFunction(value) || isForMainThread(name)) {
				this.tellOfAttribute(node, name, value, kind);
			}
		}
		for (const { event } of node.listening.values()) {
			this.deps.warnings?.bindPrefix(node, event);
		}
	}

	/** Tells the app of an attribute that doesn't reach Lynx's element; `kind` is what its name means there. */
	private tellOfAttribute(
		node: ElementNode,
		name: string,
		value: AttributeValue,
		kind: AttributeKind,
	): void {
		if (kind === "ref") {
			if (value !== null && !hasJson(value, isRefJson)) {
				this.deps.warnings?.notARef(node, name);
			}
		} else if (kind === "gesture") {
			this.tellOfGesture(node, name, value);
		} else if (kind === "main-thread-event" && mainThreadEvent(name) === null) {
			this.deps.warnings?.unknownMainThreadName(node, name);
		} else if (kind === "main-thread-event" && isFunction(value)) {
			this.deps.warnings?.notForMainThread(node, name);
		} else if (isFunction(value)) {
			this.deps.warnings?.lynxSpelling(node, name);
		} else if (isUnsendable(value)) {
			const problem = "the value can't cross to the main thread.";
			this.deps.report(new Error(`<${node.tag} ${name}>: ${problem} ${value.unsendable}`));
		} else if (kind === "unused") {
			this.deps.warnings?.reuseIdentifier();
		}
	}

	private tellOfGesture(node: ElementNode, name: string, value: AttributeValue): void {
		if (isUnsendable(value) && !isFunction(value)) {
			this.deps.report(new Error(`<${node.tag} ${name}>: ${value.unsendable}`));
		} else if (value !== null && value !== false && !hasJson(value, isGesturesJson)) {
			this.deps.warnings?.notAGesture(node, name);
		}
	}

	/** Code set `element`'s style properties; it is in this tree. */
	stylesSet(element: ElementNode, properties: StyleProperties): void {
		if (this.hydration.matchAround(element)) return;
		this.writeFor(element, Op.SetStyles, properties);
	}

	/** Writes the op for the style properties code set on `node`, when it has some. */
	private writeInlineStyles(node: ElementNode): void {
		const inlineStyles = node.inlineStyles();
		if (inlineStyles !== null) {
			this.writeFor(node, Op.SetStyles, inlineStyles);
		}
	}

	/** The app's `node`, which is in this tree, listens to `event` from now. */
	listens(node: ElementNode, event: LynxEvent): void {
		if (this.hydration.matchAround(node)) return;
		this.deps.warnings?.bindPrefix(node, event);
		this.listen(node, event);
	}

	/** Lynx's element of `node` listens to `event`. */
	listen(node: TreeNode, { bindType, name }: LynxEvent): void {
		this.writeFor(node, Op.Listen, bindType, name);
	}

	/** The main thread starts over: it hears what the root listens to again. */
	listenOnRootAgain(): void {
		for (const { event } of this.root.listening.values()) {
			this.listen(this.root, event);
		}
	}

	/** Lynx's element of `node` stops listening to `event`. */
	unlisten(node: TreeNode, { bindType, name }: LynxEvent): void {
		if (this.hydration.matchAround(node)) return;
		this.writeFor(node, Op.Unlisten, bindType, name);
	}

	/** The app's `value` for the input `node` is `text` now. */
	private writeValue(node: ElementNode, text: string): void {
		const known = this.inputTexts.written(node, text);
		if (known !== null) {
			this.writeFor(node, Op.SetValue, text, known);
		}
	}

	/**
	 * Asks the main thread about `element`'s Lynx element, with the op `write` adds. `refused` runs
	 * before the app hears of a call that failed.
	 */
	ask(
		element: ElementNode,
		write: (id: number, call: number) => void,
		refused: () => void = () => {},
	): Promise<unknown> {
		const call = this.deps.call();
		return new Promise((resolve, reject) => {
			// The answer also rejects when the page ends before the first frame comes.
			call.answer.then(resolve, (error: unknown) => {
				refused();
				reject(error);
			});
			this.hydration.whenReady(() => {
				this.hydration.matchAround(element);
				if (element.tree === this) {
					write(element.elementId, call.id);
				} else {
					reject(new Error(`<${element.tag}> left the page before Lynx could be asked.`));
				}
			});
		});
	}

	/** The name of the next animation code starts, which no other has. */
	nextAnimation(): string {
		return `background-${++this.animations}`;
	}

	/** The first frame gave the ids before `nextId`. */
	startIdsAt(nextId: number): void {
		this.nextId = nextId;
	}

	/** Takes the first frame's element or text `id` as `node`'s, whose `parent` has its own. */
	adopt(node: TreeNode, id: number, parent: TreeNode): void {
		this.assignId(node, id, parent);
		if (!(node instanceof ElementNode)) return;
		this.writeInlineStyles(node);
		// Hydration sends only what differs, so what both threads misnamed is reported here.
		this.tellOf(node, true);
		this.deps.warnings?.crowdedScrollView(node);
	}

	/** Takes the first frame's element or text `id` off `parent`'s and releases it. */
	remove(parent: TreeNode, id: number, under: readonly number[]): void {
		this.writeFor(parent, Op.Remove, id);
		this.write(parent.row, Op.Release, id);
		for (const each of under) {
			this.write(parent.row, Op.Release, each);
		}
	}

	/** Adds an op about `node`'s Lynx element, to the ops of the row the element is in. */
	writeFor<Code extends Op>(node: TreeNode, op: Code, ...rest: AfterId<Operands[Code]>): void {
		this.rowOps.opsFor(node.row, this.deps.ops()).push(op, node.elementId, ...rest);
	}

	/** Adds an op about what is in `row`, or outside every row. */
	write<Code extends Op>(row: Row | null, op: Code, ...operands: Operands[Code]): void {
		writeOp(this.rowOps.opsFor(row, this.deps.ops()), op, ...operands);
	}

	/** Lets go of `node`'s Lynx element and those under it; a row's go with the row, or with its list. */
	private release(node: TreeNode, withRow = false): void {
		if (node.tree !== this) return;
		const own = ownRow(node);
		if (own !== null) {
			this.hydration.forget(own);
		}
		if (!withRow && node.elementId !== 0) {
			this.write(own === null ? node.row : own.outer, Op.Release, node.elementId);
		}
		this.elements.delete(node.elementId);
		this.inputTexts.forget(node.elementId);
		this.deps.forget(node.elementId);
		node.tree = undefined;
		node.elementId = 0;
		node.row = null;
		for (let child = node.firstChild; child !== null; child = child.nextSibling) {
			this.release(child, withRow || own !== null || node.tag === "list");
		}
	}
}

/** An op's operands after the id of the element it is about. */
type AfterId<All> = All extends readonly [id: number, ...rest: infer Rest] ? Rest : never;

/** Whether `value` is an object whose JSON is what `is` tells. */
function hasJson(value: AttributeValue, is: (json: object) => boolean): boolean {
	if (typeof value !== "object" || value === null || isUnsendable(value)) return false;
	// Boundary: the value's JSON is of an object.
	return is(JSON.parse(value.json) as object);
}

/** The row `node` is the `<list-item>` of; `null` for any other node. */
function ownRow({ row, elementId }: TreeNode): Row | null {
	return row?.id === elementId ? row : null;
}
