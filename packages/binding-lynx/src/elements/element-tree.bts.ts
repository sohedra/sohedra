import { jsonForMainThread } from "../functions/functions.bts.ts";
import { isRefJson } from "../functions/main-thread-function.ts";
import type { MainThreadFunction, Sent } from "../functions/main-thread-function.ts";
import { isGesturesJson } from "../gestures/gestures.ts";
import { isRowAttribute, rowKey } from "../lists/row-attributes.ts";
import { RowPieces } from "../lists/row-pieces.bts.ts";
import type { Row } from "../lists/row-pieces.bts.ts";
import type { Call } from "../page/waiting-calls.ts";
import { RunningAnimation } from "./animation.ts";
import type { AnimatedElement, ElementAnimation } from "./animation.ts";
import {
	attributeText,
	inputText,
	isFunction,
	isInputText,
	isUnsendable,
} from "./attribute-values.ts";
import type { AttributeValue } from "./attribute-values.ts";
import { ElementNode } from "./element-node.bts.ts";
import {
	isForMainThread,
	isOwnInput,
	MAIN_THREAD_GESTURE,
	MAIN_THREAD_REF,
	mainThreadEvent,
} from "./event-names.ts";
import type { LynxEvent } from "./event-names.ts";
import type { AnimationOptions, Keyframe } from "./keyframes.ts";
import { Op, ROOT_ID, writeAttribute, writeOp } from "./ops.ts";
import type { Operands, StyleProperties } from "./ops.ts";
import { isInput, isTextElement } from "./tags.ts";
import type { TreeNode } from "./tree-node.bts.ts";
import { Warnings } from "./warnings.bts.ts";

export interface ElementTreeBackgroundDeps {
	/** The ops the page sends next, which each op is added to. */
	ops(): unknown[];
	/** A call of the main thread, whose id an op carries. */
	call(): Call;
	/** An element or a call has these for the main thread. */
	hold(sent: readonly Sent[]): void;
	/** An element or a call that had these no longer does. */
	letGo(sent: readonly Sent[]): void;
	/** The app wrote something Lynx ignores. */
	warn(text: string): void;
	/** Something the app wrote can't go on the page: it was left out, the rest of the patch goes. */
	report(error: Error): void;
}

/** What a row of the first frame holds, before its nodes are matched with it. */
interface UnmatchedRow {
	readonly node: TreeNode;
	/** The ids the main thread may have given in the row end here. */
	readonly lastId: number;
	match(): void;
}

/**
 * The page's elements on the background: the root the app mounts into, the ids, and the ops that
 * keep the main thread's element trees in step. A node gets a Lynx element when it first goes under
 * a node that has one, and keeps it until Svelte removes it.
 */
export class ElementTreeBackground {
	private readonly deps: ElementTreeBackgroundDeps;
	readonly root: TreeNode;
	private nextId = ROOT_ID + 1;
	private readonly warnings: Warnings;
	private readonly pieces = new RowPieces((ops, row, piece, isWhole) => {
		writeOp(ops, isWhole ? Op.WholeRow : Op.Row, row.id, piece);
	});
	/** The elements that have a Lynx element, by id: the main thread answers queries with ids. */
	private readonly elements = new Map<number, ElementNode>();
	/** The rows whose nodes are in this tree without ids, until something needs them. */
	private readonly unmatched = new Map<Row, UnmatchedRow>();
	/** What each element has for the main thread, by the element's id and the attribute's name. */
	private readonly sent = new Map<number, Map<string, readonly Sent[]>>();
	/** The text of each input as the background last had it, by id: an event's, or the app's own. */
	private readonly inputTexts = new Map<number, string>();
	/** How many animations code started. */
	private animations = 0;
	/** What code asked while the tree waits for the first frame; `null` when it doesn't wait. */
	private held: (() => void)[] | null = null;

	constructor(deps: ElementTreeBackgroundDeps) {
		this.deps = deps;
		this.warnings = new Warnings(
			(text) => deps.warn(text),
			(error) => deps.report(error),
		);
		this.root = new ElementNode("page");
		this.root.tree = this;
		this.root.elementId = ROOT_ID;
	}

	/** The element whose Lynx element has the id, while it is on the page. */
	element(id: number): ElementNode | undefined {
		if (!this.elements.has(id)) {
			// Matching a row adds those of the lists in it, which this then comes to.
			for (const [row, { lastId }] of this.unmatched) {
				if (id > row.id && id <= lastId) {
					this.matchRow(row);
				}
			}
		}
		return this.elements.get(id);
	}

	/** Whether a first frame is on screen that this tree hasn't hydrated: no node has an id yet. */
	get waits(): boolean {
		return this.held !== null;
	}

	/** Called before the app mounts behind a first frame: the tree writes no ops until `hydrate`. */
	waitForFirstFrame(): void {
		this.held = [];
	}

	/** The mount ended before its first frame came: the next one writes its ops as it mounts. */
	stopWaiting(): void {
		this.held = null;
	}

	/**
	 * Makes the first frame this tree's: `match` adopts, adds and removes nodes until the main
	 * thread's elements are the app's. Then what code asked meanwhile goes out. New ids start at `nextId`.
	 */
	hydrate(nextId: number, match: () => void): void {
		const held = this.held ?? [];
		this.held = null;
		this.nextId = nextId;
		match();
		for (const send of held) {
			send();
		}
	}

	/** Takes the first frame's element or text `id` as `node`'s, whose parent has its own. */
	adopt(node: TreeNode, id: number): void {
		if (node.parent === null) return;
		this.assignId(node, id, node.parent);
		if (!(node instanceof ElementNode)) return;
		const codeStyles = node.codeStyles();
		if (codeStyles !== null) {
			this.write(node.row, Op.SetStyles, id, codeStyles);
		}
		// Hydration sends only what differs, so what both threads misnamed is reported here.
		for (const [name, value] of node.attributes) {
			if (isFunction(value) || isForMainThread(name)) {
				this.tellOfAttribute(node, name, value);
			}
		}
		for (const { event } of node.listening.values()) {
			this.warnings.bindPrefix(node, event);
		}
		this.warnings.crowdedScrollView(node);
	}

	/**
	 * Leaves what the row `node` holds, which the first frame gave at most `size` ids, for `match` to
	 * adopt, add and remove: when the row is on screen, when something in it changes or is asked, or
	 * when the page is idle.
	 */
	matchLater(node: TreeNode, size: number, match: () => void): void {
		const { row } = node;
		if (row === null) return;
		this.unmatched.set(row, { node, lastId: row.id + size, match });
		setTree(node, this, row);
	}

	get hasRowsToMatch(): boolean {
		return this.unmatched.size > 0;
	}

	matchNextRow(): void {
		for (const row of this.unmatched.keys()) {
			this.matchRow(row);
			return;
		}
	}

	/** Matches the rows `ids`, which are on screen; those matched or gone by now are left. */
	matchRows(ids: readonly number[]): void {
		for (const id of ids) {
			this.matchRow(this.elements.get(id)?.row ?? null);
		}
	}

	/** Gives `node`, which the first frame has no element for, one under its parent's. */
	add(node: TreeNode): void {
		if (node.parent !== null) {
			this.create(node, node.parent);
		}
	}

	/** Takes the first frame's element or text `id` off `parent`'s and releases it. */
	remove(parent: TreeNode, id: number, under: readonly number[]): void {
		this.write(parent.row, Op.Remove, parent.elementId, id);
		this.write(parent.row, Op.Release, id);
		for (const each of under) {
			this.write(parent.row, Op.Release, each);
		}
	}

	/**
	 * `node` went under its parent from `from`. Its Lynx element leaves `from`'s, and goes under the
	 * parent's when the parent has one; a node that leaves for a parent without one keeps its element.
	 * One that goes to another row gets a new element, as rows are made apart.
	 */
	placed(node: TreeNode, from: TreeNode | null): void {
		if (this.waits) return;
		const parent = node.parent;
		const isMatchedWithParent = this.isUnmatched(parent);
		if (isMatchedWithParent || this.isUnmatched(from)) {
			this.removed(node, from);
			this.matchContents(parent);
			if (isMatchedWithParent) return;
		}
		if (node.tree === this && from?.tree === this) {
			this.write(from.row, Op.Remove, from.elementId, node.elementId);
		}
		if (parent?.tree !== this) return;
		if (node.tree === this && this.staysInRow(node, parent)) {
			this.writeInsert(node, parent, this.idAfter(node));
		} else {
			this.release(node);
			this.create(node, parent);
		}
		this.warnings.crowdedScrollView(parent);
	}

	/** Svelte removed `node` from `from`: its Lynx element and every one under it are released. */
	removed(node: TreeNode, from: TreeNode | null): void {
		if (this.waits) return;
		if (from?.tree === this && node.elementId !== 0) {
			this.write(from.row, Op.Remove, from.elementId, node.elementId);
		}
		this.release(node);
		this.matchContents(from);
	}

	/** An attribute of `node`, which is in this tree or its parent is, changed; `null` removes it. */
	attributeChanged(node: ElementNode, name: string, value: AttributeValue): void {
		if (this.matchAround(node)) return;
		if (name === "item-key" && node.parent?.tag === "list") {
			this.rowKeyChanged(node, node.parent);
		} else if (node.tree === this) {
			this.tellOfAttribute(node, name, value);
			if (isInput(node.tag) && isInputText(name)) {
				// `default-value` is only for the field's start.
				if (name === "value") {
					this.writeValue(node, attributeText(value) ?? "");
				}
			} else {
				this.writeAttribute(node, name, value);
			}
		}
	}

	/** The app's `value` for the input `node` is `text` now. */
	private writeValue(node: ElementNode, text: string): void {
		const known = this.inputTexts.get(node.elementId) ?? "";
		// Without a listener the user may have changed it since.
		if (text === known && [...node.listening.keys()].some((key) => isOwnInput(key))) return;
		this.inputTexts.set(node.elementId, text);
		this.write(node.row, Op.SetValue, node.elementId, text, known);
	}

	/** The input `node` has `text`: the first frame drew it, or the user's change says so. */
	inputHas(node: ElementNode, text: string): void {
		this.inputTexts.set(node.elementId, text);
	}

	/** The app's `node`, which is in this tree, listens to `event` from now. */
	listens(node: ElementNode, event: LynxEvent): void {
		if (this.matchAround(node)) return;
		this.warnings.bindPrefix(node, event);
		this.listen(node, event);
	}

	/** Lynx's element of `node` listens to `event`. */
	listen(node: TreeNode, { bindType, name }: LynxEvent): void {
		this.write(node.row, Op.Listen, node.elementId, bindType, name);
	}

	/** Lynx's element of `node` stops listening to `event`. */
	unlisten(node: TreeNode, { bindType, name }: LynxEvent): void {
		if (this.matchAround(node)) return;
		this.write(node.row, Op.Unlisten, node.elementId, bindType, name);
	}

	/** Code set `element`'s style properties; it is in this tree. */
	stylesSet(element: ElementNode, properties: StyleProperties): void {
		if (this.matchAround(element)) return;
		this.write(element.row, Op.SetStyles, element.elementId, properties);
	}

	/** `node`'s text changed; it is in this tree, or its parent is. */
	textChanged(node: TreeNode): void {
		if (this.waits || this.matchAround(node)) return;
		if (node.tree === this) {
			this.write(node.row, Op.SetText, node.elementId, node.text);
		} else if (node.parent !== null) {
			this.warnings.misplacedText(node, node.parent);
		}
	}

	/** Writes the rows `ids` whole, which the main thread asked for; one that left meanwhile isn't. */
	writeRows(ids: readonly number[]): void {
		for (const id of ids) {
			const node = this.elements.get(id);
			const row = node === undefined ? null : ownRow(node);
			if (node !== undefined && row !== null) {
				this.matchAllIn(row);
				this.pieces.writeWhole(row, this.deps.ops(), () => this.writeNode(node));
			}
		}
	}

	/** The params become text now: ones that can't cross reject here, not the patch they'd go in. */
	invoke(element: ElementNode, method: string, params: object): Promise<unknown> {
		let text: string;
		try {
			text = JSON.stringify(params);
		} catch (error) {
			return Promise.reject(error);
		}
		return this.ask(element, (id, call) => {
			if (isInput(element.tag) && method === "setValue") {
				const given = "value" in params ? params.value : "";
				this.inputTexts.set(id, typeof given === "string" ? given : "");
			}
			element.isHeld = true;
			this.write(element.row, Op.Hold, id);
			this.write(null, Op.Invoke, id, call, method, text);
		});
	}

	animate(
		element: ElementNode,
		keyframes: readonly Keyframe[],
		options: AnimationOptions | number,
	): ElementAnimation {
		const reached: AnimatedElement = {
			start: (start) => {
				return this.ask(element, (id, call) => this.write(null, Op.Animate, id, call, start));
			},
			control: (control) => {
				this.whenReady(() => {
					if (element.tree === this) {
						this.write(null, Op.ControlAnimation, element.elementId, control);
					}
				});
			},
		};
		return new RunningAnimation(reached, `background-${++this.animations}`, keyframes, options);
	}

	/** Runs `run` with `args` on the main thread, which then has all that changed by now. */
	async runOnMainThread(run: MainThreadFunction, args: readonly unknown[]): Promise<unknown> {
		const { json, sent = [] } = jsonForMainThread({ run, args });
		const call = this.deps.call();
		this.deps.hold(sent);
		this.write(null, Op.Run, call.id, json);
		try {
			return await call.answer;
		} finally {
			this.deps.letGo(sent);
		}
	}

	computedStyle(element: ElementNode, name: string): Promise<unknown> {
		return this.ask(element, (id, call) => this.write(null, Op.ComputedStyle, id, call, name));
	}

	async querySelector(element: ElementNode, selector: string): Promise<ElementNode | null> {
		const id = await this.ask(element, (id, call) => {
			this.write(null, Op.QuerySelector, id, call, selector);
		});
		return (typeof id === "number" && this.element(id)) || null;
	}

	async querySelectorAll(element: ElementNode, selector: string): Promise<ElementNode[]> {
		const ids = await this.ask(element, (id, call) => {
			this.write(null, Op.QuerySelectorAll, id, call, selector);
		});
		const found: ElementNode[] = [];
		if (!Array.isArray(ids)) return found;
		for (const id of ids) {
			const match = typeof id === "number" ? this.element(id) : undefined;
			if (match !== undefined) {
				found.push(match);
			}
		}
		return found;
	}

	/** Gives `node` and what it holds Lynx elements under `parent`'s. */
	private create(node: TreeNode, parent: TreeNode): void {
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
				this.warnings.misplacedText(node, parent);
				return false;
			}
			this.assignId(node, this.nextId++, parent);
			return true;
		}
		if (parent.tag === "list" && !this.canBeRow(node, parent)) return false;
		this.assignId(node, this.nextId++, parent);
		for (const [name, value] of node.attributes) {
			this.tellOfAttribute(node, name, value);
		}
		for (const { event } of node.listening.values()) {
			this.warnings.bindPrefix(node, event);
		}
		for (let child = node.firstChild; child !== null; child = child.nextSibling) {
			this.enter(child, node);
		}
		this.warnings.crowdedScrollView(node);
		return true;
	}

	/** Writes the ops that make `node`'s Lynx element with all it has and holds, to be put in place after. */
	private writeNode(node: TreeNode): void {
		if (!(node instanceof ElementNode)) {
			this.write(node.row, Op.CreateText, node.elementId, node.text);
			return;
		}
		this.write(node.row, Op.CreateElement, node.elementId, node.tag);
		for (const [name, value] of node.attributes) {
			if (!isInput(node.tag) || !isInputText(name)) {
				this.writeAttribute(node, name, value);
			}
		}
		if (isInput(node.tag)) {
			// A row written again has what the user typed in it.
			const text = this.inputTexts.get(node.elementId) ?? inputText(node.attributes);
			this.inputTexts.set(node.elementId, text);
			if (text !== "") {
				this.writeAttribute(node, "default-value", text);
			}
		}
		const codeStyles = node.codeStyles();
		if (codeStyles !== null) {
			this.write(node.row, Op.SetStyles, node.elementId, codeStyles);
		}
		for (const { event } of node.listening.values()) {
			this.listen(node, event);
		}
		if (node.isHeld) {
			this.write(node.row, Op.Hold, node.elementId);
		}
		for (let child = node.firstChild; child !== null; child = child.nextSibling) {
			if (child.elementId !== 0) {
				this.writeNode(child);
				this.writeInsert(child, node, 0);
			}
		}
	}

	private writeInsert(node: TreeNode, parent: TreeNode, beforeId: number): void {
		this.write(parent.row, Op.Insert, parent.elementId, node.elementId, beforeId);
	}

	/** Whether `node` shows in `list`; the app is told why when it doesn't. */
	private canBeRow(node: ElementNode, list: TreeNode): boolean {
		if (node.tag !== "list-item") {
			this.warnings.notARow(node);
			return false;
		}
		if (rowKey(node.attributes.get("item-key")) === null) {
			this.warnings.rowWithoutKey(node, list);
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
			this.write(list.row, Op.Remove, list.elementId, node.elementId);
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

	/** Tells the app of an attribute that doesn't reach Lynx's element. */
	private tellOfAttribute(node: ElementNode, name: string, value: AttributeValue): void {
		if (name === MAIN_THREAD_REF) {
			if (value !== null && !hasJson(value, isRefJson)) {
				this.warnings.notARef(node, name);
			}
		} else if (name === MAIN_THREAD_GESTURE) {
			this.tellOfGesture(node, name, value);
		} else if (isForMainThread(name) && mainThreadEvent(name) === null) {
			this.warnings.unknownMainThreadName(node, name);
		} else if (isForMainThread(name) && isFunction(value)) {
			this.warnings.notForMainThread(node, name);
		} else if (isFunction(value)) {
			this.warnings.lynxSpelling(node, name);
		} else if (isUnsendable(value)) {
			const problem = "the value can't cross to the main thread.";
			this.deps.report(new Error(`<${node.tag} ${name}>: ${problem} ${value.unsendable}`));
		} else if (name === "reuse-identifier") {
			this.warnings.reuseIdentifier();
		}
	}

	private tellOfGesture(node: ElementNode, name: string, value: AttributeValue): void {
		if (isUnsendable(value) && !isFunction(value)) {
			this.deps.report(new Error(`<${node.tag} ${name}>: ${value.unsendable}`));
		} else if (value !== null && value !== false && !hasJson(value, isGesturesJson)) {
			this.warnings.notAGesture(node, name);
		}
	}

	/** A value that can't cross is left out alone. */
	private writeAttribute(node: ElementNode, name: string, value: AttributeValue): void {
		if (isForMainThread(name)) {
			this.keep(node.elementId, name, value);
		}
		if (isUnsendable(value) || name === "reuse-identifier") return;
		const own = ownRow(node);
		const row = own !== null && isRowAttribute(name) ? own.outer : node.row;
		const ops = this.pieces.opsFor(row, this.deps.ops());
		writeAttribute(ops, node.elementId, name, value);
	}

	/** Keeps what `value` has for the main thread while the element `id` has it as `name`. */
	private keep(id: number, name: string, value: AttributeValue): void {
		const byName = this.sent.get(id) ?? new Map<string, readonly Sent[]>();
		const before = byName.get(name);
		const sent =
			(typeof value === "object" && value !== null && "json" in value && value.sent) || [];
		if (before === undefined && sent.length === 0) return;
		this.sent.set(id, byName);
		byName.set(name, sent);
		this.deps.hold(sent);
		this.deps.letGo(before ?? []);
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

	/** The id of the next sibling with a Lynx element, which `node`'s goes before; 0 for none. */
	private idAfter(node: TreeNode): number {
		for (let sibling = node.nextSibling; sibling !== null; sibling = sibling.nextSibling) {
			if (sibling.tree === this) return sibling.elementId;
		}
		return 0;
	}

	/** Lets go of `node`'s Lynx element and those under it; a row's go with the row, or with its list. */
	private release(node: TreeNode, withRow = false): void {
		if (node.tree !== this) return;
		const own = ownRow(node);
		if (own !== null) {
			this.unmatched.delete(own);
		}
		if (!withRow && node.elementId !== 0) {
			this.write(own === null ? node.row : own.outer, Op.Release, node.elementId);
		}
		this.elements.delete(node.elementId);
		this.inputTexts.delete(node.elementId);
		for (const sent of this.sent.get(node.elementId)?.values() ?? []) {
			this.deps.letGo(sent);
		}
		this.sent.delete(node.elementId);
		node.tree = undefined;
		node.elementId = 0;
		node.row = null;
		for (let child = node.firstChild; child !== null; child = child.nextSibling) {
			this.release(child, withRow || own !== null || node.tag === "list");
		}
	}

	/** Asks the main thread about `element`'s Lynx element, with the op `write` adds. */
	private ask(element: ElementNode, write: (id: number, call: number) => void): Promise<unknown> {
		const call = this.deps.call();
		return new Promise((resolve, reject) => {
			// The answer also rejects when the page ends before the first frame comes.
			call.answer.then(resolve, reject);
			this.whenReady(() => {
				this.matchAround(element);
				if (element.tree === this) {
					write(element.elementId, call.id);
				} else {
					reject(new Error(`<${element.tag}> left the page before Lynx could be asked.`));
				}
			});
		});
	}

	/** Runs `send` now, or once the first frame the tree waits for is this tree's. */
	private whenReady(send: () => void): void {
		if (this.held === null) {
			send();
		} else {
			this.held.push(send);
		}
	}

	/** Whether what `node` holds is in this tree without ids. */
	private isUnmatched(node: TreeNode | null): boolean {
		const row = node?.row ?? null;
		return row !== null && this.unmatched.has(row);
	}

	/**
	 * Matches the row `node` is in when `node` has no id for that: then its element gets all that
	 * `node` has now. Whether it did.
	 */
	private matchAround(node: TreeNode): boolean {
		if (node.tree !== this || node.elementId !== 0) return false;
		while (node.elementId === 0 && this.isUnmatched(node)) {
			this.matchRow(node.row);
		}
		return true;
	}

	/** Matches what `parent` holds. In a list in a row, that is after the row around the list. */
	private matchContents(parent: TreeNode | null): void {
		while (parent !== null && this.isUnmatched(parent)) {
			this.matchRow(parent.row);
		}
	}

	private matchRow(row: Row | null): void {
		if (row === null) return;
		const unmatched = this.unmatched.get(row);
		if (unmatched === undefined) return;
		this.unmatched.delete(row);
		setTree(unmatched.node, undefined, null);
		unmatched.match();
	}

	/** Matches `row` and the rows of every list in it. */
	private matchAllIn(row: Row): void {
		// Matching a row adds those of the lists in it, which this then comes to.
		for (const each of this.unmatched.keys()) {
			if (isIn(each, row)) {
				this.matchRow(each);
			}
		}
	}

	/** Adds an op about what is in `row`, or outside every row. */
	private write<Code extends Op>(row: Row | null, op: Code, ...operands: Operands[Code]): void {
		writeOp(this.pieces.opsFor(row, this.deps.ops()), op, ...operands);
	}
}

/** Whether `value` is an object whose JSON is what `is` tells. */
function hasJson(value: AttributeValue, is: (json: object) => boolean): boolean {
	if (typeof value !== "object" || value === null || isUnsendable(value)) return false;
	// Boundary: the value's JSON is of an object.
	return is(JSON.parse(value.json) as object);
}

/** Sets the tree and the row of what `node` holds. */
function setTree(node: TreeNode, tree: ElementTreeBackground | undefined, row: Row | null): void {
	for (let child = node.firstChild; child !== null; child = child.nextSibling) {
		child.tree = tree;
		child.row = row;
		setTree(child, tree, row);
	}
}

/** Whether `row` is `outer`, or in a list in it. */
function isIn(row: Row, outer: Row): boolean {
	return row === outer || (row.outer !== null && isIn(row.outer, outer));
}

/** The row `node` is the `<list-item>` of; `null` for any other node. */
function ownRow({ row, elementId }: TreeNode): Row | null {
	return row?.id === elementId ? row : null;
}
