import { eventKey, handlerName, isOwnInput } from "../../shared/elements/events.ts";
import type { LynxEvent } from "../../shared/elements/events.ts";
import { rowKey } from "../../shared/elements/list.ts";
import { isInput } from "../../shared/elements/tags.ts";
import type { UidsMessage } from "../../shared/messages/messages.ts";
import { Op, OpReader, ROOT_ID } from "../../shared/messages/ops.ts";
import type { RowOps, StyleProperties } from "../../shared/messages/ops.ts";
import type { WaitingCalls } from "../../shared/messages/waiting-calls.ts";
import { uiMethodAnswer } from "../after-flush.ts";
import type { CallQueue, UIMethodResult } from "../after-flush.ts";
import type { ReceivedFunctions } from "../functions/main-thread-function.ts";
import type { HeldRef } from "../functions/main-thread-ref.ts";
import type { ElementFunctions, EngineElement } from "../lynx/element-functions.ts";
import type { AnimationFrames } from "../lynx/lynx.ts";
import { setAttribute } from "./attributes.ts";
import { ElementIds } from "./element-ids.ts";
import type { PageElements } from "./element-stores.ts";
import { Detectors } from "./gestures.ts";
import type { DetectorsLynx } from "./gestures.ts";
import { InputField } from "./inputs.ts";
import { List, Row } from "./list.ts";
import type { ListLynx } from "./list.ts";

export type ElementTreeLynx = AnimationFrames &
	DetectorsLynx &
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
		| "__FlushElementTree"
		| "__GetAttributeByName"
		| "__GetComputedStyleByKey"
		| "__GetElementUniqueID"
		| "__InsertElementBefore"
		| "__InvokeUIMethod"
		| "__QuerySelector"
		| "__QuerySelectorAll"
		| "__RemoveElement"
		| "__SetAttribute"
		| "__SetClasses"
		| "__SetID"
	>;

export interface ElementTreeMainThreadDeps {
	/** The run's number, which its handlers' names have. */
	readonly runNumber: number;
	readonly functions: ReceivedFunctions;
	/** The calls the run's main-thread functions made to the background, which it answers. */
	readonly ofBackground: WaitingCalls;
	/** An op threw; the ops after it are still applied. */
	report(error: unknown): void;
	/** Asks the background to write the rows `ids` whole. */
	askForRows(ids: readonly number[]): void;
	/** Tells the background that rows of the first frame were made, whose contents it may not have matched. */
	rowsMade(ids: readonly number[]): void;
	/** Tells the background of Lynx's numbers for new elements. */
	uids(message: UidsMessage): void;
}

/** A main-thread function the background calls, as `Op.Run` has it. */
interface FunctionRun {
	run(...args: readonly unknown[]): unknown;
	readonly args: readonly unknown[];
}

/** The Lynx elements one run's ops made, by the background's ids, under the page's root. */
export class ElementTreeMainThread {
	private readonly lynx: ElementTreeLynx;
	private readonly deps: ElementTreeMainThreadDeps;
	private readonly root: EngineElement;
	/** When the background's calls are answered, and where the answers go. */
	private readonly calls: CallQueue;
	private readonly stores: PageElements;
	/** The root's unique id, which every element is made in. */
	private readonly rootUid: number;
	private readonly elements = new Map<number, EngineElement>();
	private readonly lists = new Map<number, List>();
	private readonly rows = new Map<number, Row>();
	/** The lists whose rows changed since Lynx was last told. */
	private readonly changedLists = new Set<List>();
	/** The rows not made whose changes outgrew them. */
	private readonly outgrown = new Set<Row>();
	/** The rows made from the first frame's markup that the background hasn't heard of. */
	private madeFromFrame: number[] = [];
	private waitsForFrame = false;
	private readonly ids: ElementIds;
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
	/** What the root listens to for this tree, by `eventKey`. */
	private readonly rootEvents = new Map<string, LynxEvent>();

	constructor(
		lynx: ElementTreeLynx,
		root: EngineElement,
		calls: CallQueue,
		stores: PageElements,
		deps: ElementTreeMainThreadDeps,
	) {
		this.lynx = lynx;
		this.deps = deps;
		this.root = root;
		this.calls = calls;
		this.stores = stores;
		this.rootUid = lynx.__GetElementUniqueID(root);
		this.ids = new ElementIds((message) => deps.uids(message));
		this.ids.add(this.rootUid, ROOT_ID);
		this.detectors = new Detectors(lynx, stores.flattening);
		this.elements.set(ROOT_ID, root);
	}

	/** Applies a patch's ops. */
	apply(ops: readonly unknown[]): void {
		for (const list of this.lists.values()) {
			list.dropHandedBack();
		}
		this.applyIn(null, ops);
		this.tellLynx();
		this.ids.tell();
		const { runs } = this;
		this.runs = [];
		for (const run of runs) {
			run();
		}
	}

	/** Applies ops about what is in `row`, or outside every row. */
	private applyIn(row: Row | null, ops: RowOps): void {
		const reader = new OpReader("read" in ops ? ops.read() : ops);
		while (!reader.done) {
			try {
				this.applyOp(reader, row);
			} catch (error) {
				this.deps.report(error);
			}
		}
	}

	/** After ops: tells Lynx of the lists that changed, and then of the gestures. */
	private tellLynx(): void {
		for (const list of this.changedLists) {
			list.update();
		}
		this.changedLists.clear();
		this.detectors.update();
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
				this.ids.add(this.lynx.__GetElementUniqueID(element), id);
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
			case Op.Hold: {
				const id = reader.id();
				this.stores.flattening.hold(this.element(id));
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
				this.setAttribute(id, name, JSON.parse(json));
				return;
			}
			case Op.SetRowAttribute: {
				const id = reader.id();
				const name = reader.text();
				const value = reader.value();
				this.setRowAttribute(this.row(id), name, value);
				return;
			}
			case Op.SetMainThreadEvent: {
				const id = reader.id();
				const event = reader.event();
				const json = reader.json();
				this.stores.functions.listen(this.element(id), event, this.read(json));
				return;
			}
			case Op.SetMainThreadRef: {
				const id = reader.id();
				const json = reader.json();
				this.setRef(id, this.read(json));
				return;
			}
			case Op.SetGesture: {
				const id = reader.id();
				const json = reader.json();
				this.detectors.set(this.element(id), this.read(json));
				return;
			}
			case Op.SetStyles: {
				const id = reader.id();
				// Boundary: the background writes the properties `setStyleProperties` was given.
				const properties = reader.value() as StyleProperties;
				this.stores.inlineStyles.set(this.element(id), properties);
				return;
			}
			case Op.Listen: {
				const id = reader.id();
				const event = reader.event();
				this.lynx.__AddEvent(
					this.element(id),
					event.bindType,
					event.name,
					handlerName(this.deps.runNumber, id, event),
				);
				if (id === ROOT_ID) {
					this.rootEvents.set(eventKey(event), event);
				}
				if (isOwnInput(eventKey(event))) {
					this.input(id)?.listens(true);
				}
				return;
			}
			case Op.Unlisten: {
				const id = reader.id();
				const event = reader.event();
				this.unlisten(this.element(id), event);
				if (id === ROOT_ID) {
					this.rootEvents.delete(eventKey(event));
				}
				if (isOwnInput(eventKey(event))) {
					this.input(id)?.listens(false);
				}
				return;
			}
			case Op.Row: {
				const id = reader.id();
				const ops = reader.rowOps();
				const row = this.rows.get(id) ?? new Row(id);
				this.rows.set(id, row);
				inRow?.made.add(id);
				if (row.waitingOps === null) {
					this.applyIn(row, ops);
				} else if (row.keep(ops)) {
					this.outgrown.add(row);
					this.messageNextFrame();
				}
				return;
			}
			case Op.WholeRow: {
				const id = reader.id();
				const ops = reader.rowOps();
				const row = this.row(id);
				row.isAwaited = false;
				// On screen again: the elements stay, with every change they got.
				if (row.waitingOps === null && row.list?.dropOffScreen(row) !== true) return;
				this.forget(id, true);
				this.rows.set(id, row);
				row.becomeWhole(ops);
				return;
			}
			case Op.SetFirstValue: {
				const id = reader.id();
				const text = reader.text();
				this.input(id)?.start(text);
				return;
			}
			case Op.SetValue: {
				const id = reader.id();
				const text = reader.text();
				const known = reader.text();
				this.input(id)?.write(text, known);
				return;
			}
			case Op.InvokeSetValue: {
				const id = reader.id();
				const call = reader.id();
				// Boundary: the background writes the object `invoke` was given as JSON text.
				const params = JSON.parse(reader.text()) as object;
				this.setFieldValue(id, call, params);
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
			case Op.ComputedStyle: {
				const id = reader.id();
				const call = reader.id();
				const name = reader.text();
				const read = (element: EngineElement): unknown => {
					return this.lynx.__GetComputedStyleByKey(element, name);
				};
				this.query(id, call, "getComputedStyleProperty", read, (answer) => {
					this.calls.afterFlush(answer);
				});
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
			case Op.Animate: {
				const id = reader.id();
				const call = reader.id();
				const start = reader.animateArguments();
				this.animateWhenHere(id, (isHere) => {
					void this.answerLater(call, async () => {
						await this.stores.animations.start(this.elementAsked(id, isHere, "animate"), start);
						return null;
					});
				});
				return;
			}
			case Op.ControlAnimation: {
				const id = reader.id();
				const control = reader.animateArguments();
				this.animateWhenHere(id, () => {
					const element = this.elements.get(id);
					if (element !== undefined) {
						this.stores.animations.control(element, control);
					}
				});
				return;
			}
			case Op.Run: {
				const call = reader.id();
				const json = reader.text();
				this.runs.push(() => {
					void this.answerLater(call, () => {
						// Boundary: the background writes the function with a list of arguments.
						const { run, args } = this.deps.functions.read(json) as FunctionRun;
						return run(...args);
					});
				});
				return;
			}
			case Op.FreeFunction: {
				this.deps.functions.background.free(reader.id());
				return;
			}
			case Op.FreeRef: {
				this.deps.functions.refs.free(reader.id());
				return;
			}
			case Op.Reply: {
				this.deps.ofBackground.settle(reader.reply());
				return;
			}
		}
		// Each case returns. A code that no case has is a patch this thread can't read.
		throw new Error(`No op has the code ${String(op)}.`);
	}

	/**
	 * Makes an element of its tag's own kind (`element_manager.cc`, `StaticCreateFiberElement`).
	 * `__CreateElement` makes a plain one of any tag, and a `<text>` in a plain text loses its style.
	 *
	 * @workaround create-by-tag kind=lynx-gap delete-when="`__CreateElement` makes an element of its tag's own kind"
	 */
	private create(tag: string): EngineElement {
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

	private element(id: number): EngineElement {
		const element = this.elements.get(id);
		if (element === undefined) throw new Error(`No element has the id ${id}.`);
		return element;
	}

	private createList(id: number): EngineElement {
		const list = new List(this.lynx, this.rootUid, {
			make: (row) => this.makeRow(row),
			rowLeft: () => this.messageNextFrame(),
		});
		this.lists.set(id, list);
		return list.element;
	}

	/** Makes the elements of a row Lynx asked for. */
	private makeRow(row: Row): EngineElement {
		const waiting = row.waitingOps ?? [];
		row.waitingOps = null;
		for (const ops of waiting) {
			if ("read" in ops) {
				this.madeFromFrame.push(row.id);
				this.messageNextFrame();
			}
			this.applyIn(row, ops);
		}
		const element = this.element(row.id);
		for (const [name, value] of row.attributes) {
			this.lynx.__SetAttribute(element, name, value);
		}
		this.tellLynx();
		this.ids.tell();
		return element;
	}

	/**
	 * Tells the background of the rows made from the first frame, and asks for the rows to write whole,
	 * for all lists at once. Not as a row leaves: Lynx hands back a row that moved, and asks for it
	 * again right after.
	 */
	private messageNextFrame(): void {
		if (this.waitsForFrame) return;
		this.waitsForFrame = true;
		this.lynx.requestAnimationFrame(() => {
			this.waitsForFrame = false;
			if (this.madeFromFrame.length > 0) {
				this.deps.rowsMade(this.madeFromFrame);
				this.madeFromFrame = [];
			}
			const rows = [...this.lists.values()].flatMap((list) => list.rowsToDrop());
			for (const row of this.outgrown) {
				if (this.rows.has(row.id) && row.waitingOps !== null && !row.isAwaited) {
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

	private row(id: number): Row {
		const row = this.rows.get(id);
		if (row === undefined) throw new Error(`No row has the id ${id}.`);
		return row;
	}

	/** Calls the UI method once the platform has laid out this patch's flush. */
	private invoke(id: number, call: number, method: string, params: object): void {
		this.askAfterLayout(id, call, method, (element) => {
			this.lynx.__InvokeUIMethod(element, method, params, this.uiAnswer(call, method));
		});
	}

	/** Has `ask` ask an element for what `call` is answered with; what `ask` throws answers it too. */
	private askAfterLayout(
		id: number,
		call: number,
		method: string,
		ask: (element: EngineElement) => void,
	): void {
		const isHere = this.elements.has(id);
		this.calls.afterLayout(() => {
			try {
				ask(this.elementAsked(id, isHere, method));
			} catch (error) {
				this.calls.reply(call, { ok: false, error });
			}
		});
	}

	/**
	 * Answers with what `read` finds of an element: `whenHere` says when for one that is here, and any
	 * other is read once the row it is in can be made.
	 */
	private query(
		id: number,
		call: number,
		method: string,
		read: (element: EngineElement) => unknown,
		whenHere: (answer: () => void) => void = (answer) => answer(),
	): void {
		const isHere = this.elements.has(id);
		const answer = (): void => {
			this.answer(call, () => read(this.elementAsked(id, isHere, method)));
		};
		if (isHere) {
			whenHere(answer);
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

	/** Answers `call` with what `run` comes to, or what it throws. */
	private async answerLater(call: number, run: () => unknown): Promise<void> {
		try {
			this.calls.reply(call, { ok: true, value: await run() });
		} catch (error) {
			this.calls.reply(call, { ok: false, error });
		}
	}

	/** Lynx's callback of a UI method, which answers `call` with what Lynx says. */
	private uiAnswer(call: number, method: string): (answer: unknown) => void {
		return (answer) => {
			// Boundary: `__InvokeUIMethod` calls back with `{ code, data }` (`template_assembler.cc:1971-1975`).
			this.calls.reply(call, uiMethodAnswer(method, answer as UIMethodResult));
		};
	}

	/** The element `method` was asked of; `wasHere` says whether it was made by then. */
	private elementAsked(id: number, wasHere: boolean, method: string): EngineElement {
		const element = this.elements.get(id);
		if (element !== undefined) return element;
		const reason = wasHere
			? "the element left the page, or its list row left the screen, before Lynx could answer"
			: "the element is in a list row that isn't near the screen";
		throw new Error(`${method}: ${reason}.`);
	}

	private idOf(element: EngineElement): number | undefined {
		return this.ids.idOf(this.lynx.__GetElementUniqueID(element));
	}

	/** Sets one of Lynx's own attributes. */
	private setAttribute(id: number, name: string, value: unknown): void {
		setAttribute(this.lynx, this.stores, this.element(id), name, value);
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

	private addInput(id: number, element: EngineElement): void {
		const field = new InputField(this.lynx, this.calls, element, this.unsentTexts.get(id));
		this.unsentTexts.delete(id);
		this.stores.inputs.set(element, field);
		// The main thread hears an event before the background's handler.
		const event = { bindType: "bindEvent", name: "input" } as const;
		this.stores.functions.hear(element, event, (typed, run) => field.hear(typed, run));
	}

	private input(id: number): InputField | undefined {
		return this.stores.inputs.get(this.element(id));
	}

	/**
	 * The background called a field's `setValue`. Not after the layout: a `value` the app sets next
	 * comes after it. A field in a row not made waits for the layout, when the row can be.
	 */
	private setFieldValue(id: number, call: number, params: object): void {
		const answered = this.uiAnswer(call, "setValue");
		const field = this.elements.has(id) ? this.input(id) : undefined;
		if (field !== undefined) {
			field.setFromBackground(params, answered);
			return;
		}
		this.askAfterLayout(id, call, "setValue", (element) => {
			const made = this.stores.inputs.get(element);
			if (made === undefined) {
				this.lynx.__InvokeUIMethod(element, "setValue", params, answered);
			} else {
				made.setLate(params, answered);
			}
		});
	}

	/** The background tells the app of a value that is no ref. */
	private setRef(id: number, ref: unknown): void {
		const before = this.refs.get(id);
		if (before === undefined && ref === null) return;
		const held = this.stores.functions.hold(this.element(id), before, ref);
		if (held === null) {
			this.refs.delete(id);
		} else {
			this.refs.set(id, held);
		}
	}

	/** What the main thread's functions make of JSON text; `null` for none. */
	private read(json: string | null): unknown {
		return json === null ? null : this.deps.functions.read(json);
	}

	/** The element `id` is off the page: no ref or gesture has it, and its functions' calls don't wait. */
	private letGo(id: number): void {
		const element = this.elements.get(id);
		if (element !== undefined) {
			this.stores.functions.drop(element);
			this.stores.animations.drop(element);
			this.detectors.drop(element);
		}
		this.setRef(id, null);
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
			const unsent = this.stores.inputs.get(element)?.unsent;
			if (madeAgain && unsent !== undefined) {
				this.unsentTexts.set(id, unsent);
			}
		}
		this.letGo(id);
		this.elements.delete(id);
	}

	private unlisten(element: EngineElement, { bindType, name }: LynxEvent): void {
		// `null` would take away the main thread's listener too (`Element::FiberAddEvent`).
		this.lynx.__AddEvent(element, bindType, name, "");
	}

	/** Takes this tree's elements and listeners off the root, which the next tree has too. */
	clear(): void {
		for (const event of this.rootEvents.values()) {
			this.unlisten(this.root, event);
		}
		this.rootEvents.clear();
		for (const id of this.onRoot) {
			this.lynx.__RemoveElement(this.root, this.element(id));
		}
		for (const list of this.lists.values()) {
			list.end();
		}
		for (const id of this.elements.keys()) {
			this.letGo(id);
		}
		this.onRoot.clear();
		this.lists.clear();
		this.rows.clear();
		this.changedLists.clear();
		this.elements.clear();
		this.ids.clear();
	}
}
