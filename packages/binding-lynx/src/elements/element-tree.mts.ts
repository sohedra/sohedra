import type { ElementFunctions, LynxElement } from "../common/lynx/mts/element-functions.mts.ts";
import { uiMethodAnswer } from "../functions/element.mts.ts";
import type { UIMethodResult } from "../functions/element.mts.ts";
import type { HeldRef, MainThreadFunctions, MountFunctions } from "../functions/functions.mts.ts";
import { Detectors } from "../gestures/detectors.mts.ts";
import type { DetectorsLynx } from "../gestures/detectors.mts.ts";
import { List, Row } from "../lists/list.mts.ts";
import type { ListLynx } from "../lists/list.mts.ts";
import { isRowAttribute, rowKey } from "../lists/row-attributes.ts";
import type { MountCalls } from "../page/call-queues.mts.ts";
import type { ReplyMessage } from "../page/messages.ts";
import type { AnimateArguments } from "./animation.ts";
import type { Animations } from "./animations.mts.ts";
import { attributeText } from "./attribute-values.ts";
import type { CodeStyles } from "./code-styles.mts.ts";
import {
	eventKey,
	handlerName,
	isForMainThread,
	isOwnInput,
	MAIN_THREAD_GESTURE,
	MAIN_THREAD_REF,
	mainThreadEvent,
} from "./event-names.ts";
import type { Flattening } from "./flattening.mts.ts";
import { InputField } from "./inputs.mts.ts";
import type { InputFields } from "./inputs.mts.ts";
import { Op, OpReader, ROOT_ID } from "./ops.ts";
import type { Piece, StyleProperties } from "./ops.ts";
import { isInput } from "./tags.ts";

export type ElementTreeLynx = DetectorsLynx &
	ListLynx &
	Pick<
		ElementFunctions,
		| "__AddDataset"
		| "__AddEvent"
		| "__AppendElement"
		| "__CreateElement"
		| "__CreateFrame"
		| "__CreateImage"
		| "__CreateRawText"
		| "__CreateScrollView"
		| "__CreateText"
		| "__CreateView"
		| "__GetComputedStyleByKey"
		| "__GetElementUniqueID"
		| "__InsertElementBefore"
		| "__InvokeUIMethod"
		| "__QuerySelector"
		| "__QuerySelectorAll"
		| "__RemoveElement"
		| "__SetAttribute"
		| "__SetClasses"
		| "__SetDataset"
		| "__SetID"
	>;

export interface ElementTreeMainThreadDeps {
	readonly functions: MountFunctions;
	/** The background answered a main-thread function's call. */
	settle(reply: ReplyMessage): void;
	/** An op threw; the ops after it are still applied. */
	report(error: unknown): void;
	nextFrame(run: () => void): void;
	/** Asks the background to write the rows `ids` whole. */
	askForRows(ids: readonly number[]): void;
	/** Tells the background that rows of the first frame were made, whose contents it may not have matched. */
	rowsMade(ids: readonly number[]): void;
}

/** A main-thread function the background calls, as `Op.Run` has it. */
interface FunctionRun {
	run(...args: readonly unknown[]): unknown;
	readonly args: readonly unknown[];
}

/** What the page keeps of its elements, whichever mount made them. */
export interface PageElements {
	/** The `flatten` of each element, held for an element asked a UI method. */
	readonly flattening: Flattening;
	/** The inline styles, which code styles outlast Svelte's writes in. */
	readonly codeStyles: CodeStyles;
	readonly inputs: InputFields;
	readonly animations: Animations;
	readonly functions: MainThreadFunctions;
}

/** The Lynx elements one mount's ops made, by the background's ids, under the page's root. */
export class ElementTreeMainThread {
	private readonly lynx: ElementTreeLynx;
	private readonly deps: ElementTreeMainThreadDeps;
	private readonly root: LynxElement;
	/** The mount's calls: when an ask runs, and where its answer goes. */
	private readonly calls: MountCalls;
	private readonly page: PageElements;
	/** The root's unique id, which every element is made in. */
	private readonly rootUid: number;
	private readonly elements = new Map<number, LynxElement>();
	private readonly lists = new Map<number, List>();
	private readonly rows = new Map<number, Row>();
	/** The lists whose rows changed since Lynx was last told. */
	private readonly changedLists = new Set<List>();
	/** The rows not made whose changes outgrew them. */
	private readonly outgrown = new Set<Row>();
	/** The rows made from the first frame's markup that the background hasn't heard of. */
	private madeFromFrame: number[] = [];
	private waitsForFrame = false;
	/** The ids of the elements, by Lynx's unique id, for the answer to a query. */
	private readonly ids = new Map<number, number>();
	/** Each element's `data-*` attributes, which Lynx can only replace whole to remove one. */
	private readonly datasets = new Map<number, Map<string, unknown>>();
	/** The ids of the elements in rows not made that are to be animated once they are here. */
	private readonly animatedLate = new Set<number>();
	/** The texts of inputs in rows not made that the background doesn't have, by id. */
	private readonly unsentTexts = new Map<number, string>();
	/** The refs that have an element of this tree, by its id. */
	private readonly refs = new Map<number, HeldRef>();
	private readonly detectors: Detectors;
	/** The main-thread functions the patch calls, which see all of it. */
	private runs: (() => void)[] = [];
	/** The ids of the elements this tree put on the root. */
	private readonly onRoot = new Set<number>();

	constructor(
		lynx: ElementTreeLynx,
		root: LynxElement,
		calls: MountCalls,
		page: PageElements,
		deps: ElementTreeMainThreadDeps,
	) {
		this.lynx = lynx;
		this.deps = deps;
		this.root = root;
		this.calls = calls;
		this.page = page;
		this.rootUid = lynx.__GetElementUniqueID(root);
		this.detectors = new Detectors(lynx, page.flattening);
		this.elements.set(ROOT_ID, root);
	}

	/** Applies a patch's ops. */
	apply(ops: readonly unknown[]): void {
		for (const list of this.lists.values()) {
			list.dropHandedBack();
		}
		this.applyIn(null, ops);
		this.updateLists();
		this.detectors.update();
		const { runs } = this;
		this.runs = [];
		for (const run of runs) {
			run();
		}
	}

	/** Takes this tree's elements off the root. */
	clear(): void {
		for (const id of this.onRoot) {
			this.lynx.__RemoveElement(this.root, this.element(id));
		}
		for (const list of this.lists.values()) {
			list.end();
		}
		for (const id of this.elements.keys()) {
			this.letGoOfFunctions(id);
		}
		this.detectors.clear();
		this.onRoot.clear();
		this.lists.clear();
		this.rows.clear();
		this.changedLists.clear();
		this.elements.clear();
		this.ids.clear();
		this.datasets.clear();
	}

	/** Applies ops about what is in `row`, or outside every row. */
	private applyIn(row: Row | null, piece: Piece): void {
		const reader = new OpReader("read" in piece ? piece.read() : piece);
		while (!reader.done) {
			try {
				this.applyOp(reader, row);
			} catch (error) {
				this.deps.report(error);
			}
		}
	}

	/** Makes the elements of a row Lynx asked for. */
	private makeRow(row: Row): LynxElement {
		const pieces = row.pieces ?? [];
		row.pieces = null;
		for (const piece of pieces) {
			if ("read" in piece) {
				this.madeFromFrame.push(row.id);
				this.messageNextFrame();
			}
			this.applyIn(row, piece);
		}
		const element = this.element(row.id);
		for (const [name, value] of row.attributes) {
			this.lynx.__SetAttribute(element, name, value);
		}
		this.updateLists();
		this.detectors.update();
		return element;
	}

	private updateLists(): void {
		for (const list of this.changedLists) {
			list.update();
		}
		this.changedLists.clear();
	}

	/**
	 * Tells the background of the rows made from the first frame, and asks for the rows to write whole,
	 * for all lists at once. Not as a row leaves: Lynx hands back a row that moved, and asks for it
	 * again right after.
	 */
	private messageNextFrame(): void {
		if (this.waitsForFrame) return;
		this.waitsForFrame = true;
		this.deps.nextFrame(() => {
			this.waitsForFrame = false;
			if (this.madeFromFrame.length > 0) {
				this.deps.rowsMade(this.madeFromFrame);
				this.madeFromFrame = [];
			}
			const rows = [...this.lists.values()].flatMap((list) => list.rowsToDrop());
			for (const row of this.outgrown) {
				if (this.rows.has(row.id) && row.pieces !== null && !row.isAwaited) {
					rows.push(row);
				}
			}
			this.outgrown.clear();
			if (rows.length === 0) return;
			for (const row of rows) {
				row.isAwaited = true;
			}
			this.deps.askForRows(rows.map(({ id }) => id));
		});
	}

	/** Reads one op's operands, then applies it. `inRow` is the row the op is about the inside of. */
	private applyOp(reader: OpReader, inRow: Row | null): void {
		const op = reader.op();
		switch (op) {
			case Op.CreateElement: {
				const id = reader.id();
				const tag = reader.text();
				const element = tag === "list" ? this.createList(id) : this.create(tag);
				this.elements.set(id, element);
				inRow?.made.add(id);
				this.ids.set(this.lynx.__GetElementUniqueID(element), id);
				if (isInput(tag)) {
					this.addInput(id, element);
				}
				return;
			}
			case Op.CreateText: {
				const id = reader.id();
				const text = reader.text();
				this.elements.set(id, this.lynx.__CreateRawText(text));
				inRow?.made.add(id);
				return;
			}
			case Op.SetText: {
				const id = reader.id();
				const text = reader.text();
				this.lynx.__SetAttribute(this.element(id), "text", text);
				return;
			}
			case Op.SetAttribute: {
				const id = reader.id();
				const name = reader.text();
				const value = reader.value();
				this.setAttribute(id, name, value);
				return;
			}
			case Op.SetAttributeJson: {
				const id = reader.id();
				const name = reader.text();
				const json = reader.text();
				const value = isForMainThread(name)
					? this.deps.functions.read(json)
					: (JSON.parse(json) as unknown);
				this.setAttribute(id, name, value);
				return;
			}
			case Op.SetStyles: {
				const id = reader.id();
				// Boundary: the background writes the properties `setStyleProperties` was given.
				const properties = reader.value() as StyleProperties;
				this.page.codeStyles.set(this.element(id), properties);
				return;
			}
			case Op.Listen: {
				const id = reader.id();
				const event = reader.event();
				this.lynx.__AddEvent(this.element(id), event.bindType, event.name, handlerName(id, event));
				if (isOwnInput(eventKey(event))) {
					this.input(id)?.listens(true);
				}
				return;
			}
			case Op.Unlisten: {
				const id = reader.id();
				const event = reader.event();
				// `null` would take away the main thread's listener too (`Element::FiberAddEvent`).
				this.lynx.__AddEvent(this.element(id), event.bindType, event.name, "");
				if (isOwnInput(eventKey(event))) {
					this.input(id)?.listens(false);
				}
				return;
			}
			case Op.Insert: {
				const parentId = reader.id();
				const id = reader.id();
				const beforeId = reader.id();
				const list = this.lists.get(parentId);
				if (list !== undefined) {
					list.insert(this.row(id), beforeId === 0 ? null : this.row(beforeId));
					this.changedLists.add(list);
					return;
				}
				const parent = this.element(parentId);
				const child = this.element(id);
				if (beforeId === 0) {
					this.lynx.__AppendElement(parent, child);
				} else {
					this.lynx.__InsertElementBefore(parent, child, this.element(beforeId));
				}
				if (parentId === ROOT_ID) {
					this.onRoot.add(id);
				}
				return;
			}
			case Op.Remove: {
				const parentId = reader.id();
				const id = reader.id();
				const list = this.lists.get(parentId);
				if (list !== undefined) {
					list.remove(this.row(id));
					this.changedLists.add(list);
					return;
				}
				this.lynx.__RemoveElement(this.element(parentId), this.element(id));
				if (parentId === ROOT_ID) {
					this.onRoot.delete(id);
				}
				return;
			}
			case Op.Release: {
				const id = reader.id();
				const row = this.rows.get(id);
				row?.list?.release(row);
				inRow?.made.delete(id);
				this.forget(id);
				return;
			}
			case Op.Row: {
				const id = reader.id();
				const piece = reader.piece();
				const row = this.rows.get(id) ?? new Row(id);
				this.rows.set(id, row);
				inRow?.made.add(id);
				if (row.pieces === null) {
					this.applyIn(row, piece);
				} else if (row.keep(piece)) {
					this.outgrown.add(row);
					this.messageNextFrame();
				}
				return;
			}
			case Op.WholeRow: {
				const id = reader.id();
				const piece = reader.piece();
				const row = this.row(id);
				row.isAwaited = false;
				// On screen again: the elements stay, with every change they got.
				if (row.pieces === null && row.list?.dropOffScreen(row) !== true) return;
				this.forget(id, true);
				this.rows.set(id, row);
				row.becomeWhole(piece);
				return;
			}
			case Op.Hold: {
				const id = reader.id();
				this.page.flattening.hold(this.element(id));
				return;
			}
			case Op.Invoke: {
				const id = reader.id();
				const call = reader.id();
				const method = reader.text();
				// Boundary: the background writes the object `invoke` was given as JSON text.
				const params = JSON.parse(reader.text()) as object;
				this.invoke(id, call, method, params);
				return;
			}
			case Op.Run: {
				const call = reader.id();
				const json = reader.text();
				this.runs.push(() => void this.run(call, json));
				return;
			}
			case Op.Reply: {
				this.deps.settle(reader.reply());
				return;
			}
			case Op.FreeFunction: {
				this.deps.functions.freeFunction(reader.id());
				return;
			}
			case Op.FreeRef: {
				this.deps.functions.freeRef(reader.id());
				return;
			}
			case Op.SetValue: {
				const id = reader.id();
				const text = reader.text();
				const known = reader.text();
				this.input(id)?.write(text, known);
				return;
			}
			case Op.Animate: {
				const id = reader.id();
				const call = reader.id();
				const start = reader.animateArguments();
				this.animateWhenHere(id, (isHere) => void this.animate(id, call, isHere, start));
				return;
			}
			case Op.ControlAnimation: {
				const id = reader.id();
				const control = reader.animateArguments();
				this.animateWhenHere(id, () => {
					const element = this.elements.get(id);
					if (element !== undefined) {
						this.page.animations.control(element, control);
					}
				});
				return;
			}
			case Op.ComputedStyle: {
				const id = reader.id();
				const call = reader.id();
				const name = reader.text();
				const isHere = this.elements.has(id);
				const read = (): void => {
					this.answer(call, () => {
						const element = this.elementAsked(id, isHere, "getComputedStyleProperty");
						return this.lynx.__GetComputedStyleByKey(element, name);
					});
				};
				if (isHere) {
					this.calls.afterFlush(read);
				} else {
					this.calls.afterLayout(read);
				}
				return;
			}
			case Op.QuerySelector: {
				const id = reader.id();
				const call = reader.id();
				const selector = reader.text();
				this.query(id, call, "querySelector", (element) => {
					const found = this.lynx.__QuerySelector(element, selector, {});
					return found === null ? null : (this.idOf(found) ?? null);
				});
				return;
			}
			case Op.QuerySelectorAll: {
				const id = reader.id();
				const call = reader.id();
				const selector = reader.text();
				this.query(id, call, "querySelectorAll", (element) => {
					const found = this.lynx.__QuerySelectorAll(element, selector, {});
					return found.map((element) => this.idOf(element)).filter((each) => each !== undefined);
				});
				return;
			}
		}
	}

	/**
	 * Makes an element of its tag's own kind (`element_manager.cc`, `StaticCreateFiberElement`).
	 * `__CreateElement` makes a plain one of any tag, and a `<text>` in a plain text loses its style.
	 */
	private create(tag: string): LynxElement {
		switch (tag) {
			case "view":
				return this.lynx.__CreateView(this.rootUid);
			case "text":
			case "inline-text":
				return this.lynx.__CreateText(this.rootUid);
			case "x-text":
			case "x-inline-text":
				return this.lynx.__CreateText(this.rootUid, { tag: "x-text" });
			case "image":
			case "inline-image":
				return this.lynx.__CreateImage(this.rootUid);
			case "scroll-view":
			case "x-scroll-view":
			case "x-nested-scroll-view":
			case "x-scroll-view-origin":
				return this.lynx.__CreateScrollView(this.rootUid, { tag });
			case "frame":
				return this.lynx.__CreateFrame(this.rootUid);
			default:
				return this.lynx.__CreateElement(tag, this.rootUid);
		}
	}

	private addInput(id: number, element: LynxElement): void {
		const { lynx, calls } = this;
		const deps = { lynx, afterFlush: (run: () => void) => calls.afterFlush(run) };
		const field = new InputField(deps, element, this.unsentTexts.get(id));
		this.unsentTexts.delete(id);
		this.page.inputs.set(element, field);
		// The main thread hears an event before the background's handler.
		const event = { bindType: "bindEvent", name: "input" } as const;
		this.page.functions.hear(element, event, (typed, run) => field.hear(typed, run));
	}

	private createList(id: number): LynxElement {
		const list = new List(this.lynx, this.rootUid, {
			make: (row) => this.makeRow(row),
			rowLeft: () => this.messageNextFrame(),
		});
		this.lists.set(id, list);
		return list.element;
	}

	/**
	 * The element or row `id` is off the page: nothing finds it, or what is in it, by id. One that is
	 * `madeAgain` later gets its inputs' texts back.
	 */
	private forget(id: number, madeAgain = false): void {
		const row = this.rows.get(id);
		if (row !== undefined) {
			this.rows.delete(id);
			for (const each of row.made) {
				this.forget(each, madeAgain);
			}
			return;
		}
		const list = this.lists.get(id);
		if (list !== undefined) {
			list.end();
			this.lists.delete(id);
			this.changedLists.delete(list);
			for (const each of list.rows) {
				this.forget(each.id, madeAgain);
			}
		}
		const element = this.elements.get(id);
		if (element !== undefined) {
			this.ids.delete(this.lynx.__GetElementUniqueID(element));
			this.detectors.forget(element);
			const unsent = this.page.inputs.get(element)?.unsent;
			if (madeAgain && unsent !== undefined) {
				this.unsentTexts.set(id, unsent);
			}
		}
		this.letGoOfFunctions(id);
		this.elements.delete(id);
		this.datasets.delete(id);
	}

	/** The element `id` is off the page: no ref has it, and its functions' calls don't wait. */
	private letGoOfFunctions(id: number): void {
		const element = this.elements.get(id);
		if (element !== undefined) {
			this.page.functions.drop(element);
			this.page.animations.drop(element);
		}
		this.setRef(id, null);
	}

	/** Runs a main-thread function for the background's `call`, and answers with how it ended. */
	private async run(call: number, json: string): Promise<void> {
		try {
			// Boundary: the background writes the function with a list of arguments.
			const { run, args } = this.deps.functions.read(json) as FunctionRun;
			this.calls.reply(call, { ok: true, value: await run(...args) });
		} catch (error) {
			this.calls.reply(call, { ok: false, error });
		}
	}

	/**
	 * Runs `run` now, or once the row the element `id` is in can be made. What comes meanwhile waits
	 * too, so that a cancel doesn't come before its animation.
	 */
	private animateWhenHere(id: number, run: (isHere: boolean) => void): void {
		if (this.elements.has(id) && !this.animatedLate.has(id)) {
			run(true);
			return;
		}
		this.animatedLate.add(id);
		this.calls.afterLayout(() => {
			this.animatedLate.delete(id);
			run(false);
		});
	}

	/** Starts an animation for the background's `call`, and answers when it ends. */
	private async animate(
		id: number,
		call: number,
		isHere: boolean,
		start: AnimateArguments,
	): Promise<void> {
		try {
			await this.page.animations.start(this.elementAsked(id, isHere, "animate"), start);
			this.calls.reply(call, { ok: true, value: null });
		} catch (error) {
			this.calls.reply(call, { ok: false, error });
		}
	}

	/** Calls the UI method once the platform has laid out this patch's flush. */
	private invoke(id: number, call: number, method: string, params: object): void {
		const answered = (answer: unknown): void => {
			// Boundary: `__InvokeUIMethod` calls back with `{ code, data }` (`template_assembler.cc:1971-1975`).
			this.calls.reply(call, uiMethodAnswer(method, answer as UIMethodResult));
		};
		const isHere = this.elements.has(id);
		if (isHere && method === "setValue" && this.input(id) !== undefined) {
			// Not after the layout: a `value` the app sets next comes after it.
			this.input(id)?.setFromBackground(params, answered);
			return;
		}
		this.calls.afterLayout(() => {
			try {
				const element = this.elementAsked(id, isHere, method);
				const field = this.page.inputs.get(element);
				if (method === "setValue" && field !== undefined) {
					field.setFromBackground(params, answered);
				} else {
					this.lynx.__InvokeUIMethod(element, method, params, answered);
				}
			} catch (error) {
				this.calls.reply(call, { ok: false, error });
			}
		});
	}

	/** Answers with what `read` finds under an element: now, or once the row it is in can be made. */
	private query(
		id: number,
		call: number,
		method: string,
		read: (element: LynxElement) => unknown,
	): void {
		const isHere = this.elements.has(id);
		const answer = (): void => {
			this.answer(call, () => read(this.elementAsked(id, isHere, method)));
		};
		if (isHere) {
			answer();
		} else {
			this.calls.afterLayout(answer);
		}
	}

	/** Answers `call` with what `read` returns, or what it throws. */
	private answer(call: number, read: () => unknown): void {
		try {
			this.calls.reply(call, { ok: true, value: read() });
		} catch (error) {
			this.calls.reply(call, { ok: false, error });
		}
	}

	/** The element `method` was asked of; `wasHere` says whether it was made by then. */
	private elementAsked(id: number, wasHere: boolean, method: string): LynxElement {
		const element = this.elements.get(id);
		if (element !== undefined) return element;
		const reason = wasHere
			? "the element left the page, or its list row left the screen, before Lynx could answer"
			: "the element is in a list row that isn't near the screen";
		throw new Error(`${method}: ${reason}.`);
	}

	private idOf(element: LynxElement): number | undefined {
		return this.ids.get(this.lynx.__GetElementUniqueID(element));
	}

	private setAttribute(id: number, name: string, value: unknown): void {
		const row = this.rows.get(id);
		if (row !== undefined && isRowAttribute(name)) {
			this.setRowAttribute(row, name, value);
			return;
		}
		const element = this.element(id);
		if (name.startsWith("data-")) {
			this.setData(id, element, name.slice("data-".length), value);
		} else if (name === MAIN_THREAD_REF) {
			this.setRef(id, value);
		} else if (name === MAIN_THREAD_GESTURE) {
			this.detectors.set(element, value);
		} else if (isForMainThread(name)) {
			this.setMainThreadFunction(element, name, value);
		} else if (name === "default-value" && this.page.inputs.has(element)) {
			this.page.inputs.get(element)?.start(attributeText(value) ?? "");
		} else {
			setAttribute(this.lynx, this.page, element, name, value);
		}
	}

	/** The background tells the app of a value that is no ref. */
	private setRef(id: number, ref: unknown): void {
		const before = this.refs.get(id);
		if (before === undefined && ref === null) return;
		const held = this.page.functions.hold(this.element(id), before, ref);
		if (held === null) {
			this.refs.delete(id);
		} else {
			this.refs.set(id, held);
		}
	}

	/** The background tells the app of a name that is no event. */
	private setMainThreadFunction(element: LynxElement, name: string, value: unknown): void {
		const event = mainThreadEvent(name);
		if (event !== null) {
			this.page.functions.listen(element, event, value);
		}
	}

	/** A row's own attribute: for its list, and for its element when it is made. */
	private setRowAttribute(row: Row, name: string, value: unknown): void {
		const given = name === "item-key" ? rowKey(value) : value;
		// A row written whole comes with those it had.
		if ((row.attributes.get(name) ?? null) === given) return;
		row.setAttribute(name, given);
		if (row.list !== undefined) {
			this.changedLists.add(row.list);
		}
		if (row.element !== undefined) {
			this.lynx.__SetAttribute(row.element, name, given);
		}
	}

	private setData(id: number, element: LynxElement, key: string, value: unknown): void {
		const dataset = this.datasets.get(id) ?? new Map<string, unknown>();
		this.datasets.set(id, dataset);
		if (value !== null) {
			dataset.set(key, value);
			this.lynx.__AddDataset(element, key, value);
			return;
		}
		if (!dataset.delete(key)) return;
		this.lynx.__SetDataset(element, Object.fromEntries(dataset));
	}

	private row(id: number): Row {
		const row = this.rows.get(id);
		if (row === undefined) throw new Error(`No row has the id ${id}.`);
		return row;
	}

	private input(id: number): InputField | undefined {
		return this.page.inputs.get(this.element(id));
	}

	private element(id: number): LynxElement {
		const element = this.elements.get(id);
		if (element === undefined) throw new Error(`No element has the id ${id}.`);
		return element;
	}
}

/** Sets an attribute through the element function Lynx keeps it with. */
export function setAttribute(
	lynx: Pick<ElementFunctions, "__SetAttribute" | "__SetClasses" | "__SetID">,
	{ flattening, codeStyles }: Pick<PageElements, "flattening" | "codeStyles">,
	element: LynxElement,
	name: string,
	value: unknown,
): void {
	switch (name) {
		case "class":
			lynx.__SetClasses(element, attributeText(value) ?? "");
			return;
		case "id":
			lynx.__SetID(element, attributeText(value) ?? undefined);
			return;
		case "flatten":
			flattening.set(element, value);
			return;
		case "style":
			codeStyles.write(
				element,
				typeof value === "object" && value !== null ? value : (attributeText(value) ?? ""),
			);
			return;
		default:
			lynx.__SetAttribute(element, name, value);
	}
}
