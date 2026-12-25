import { UNSET_ROW_ATTRIBUTES } from "../../shared/elements/list.ts";
import type { RowOps } from "../../shared/messages/ops.ts";
import type { ElementFunctions, EngineElement } from "../lynx/element-functions.ts";

export type ListLynx = Pick<
	ElementFunctions,
	| "__AppendElement"
	| "__CreateList"
	| "__FlushElementTree"
	| "__GetElementUniqueID"
	| "__RemoveElement"
	| "__SetAttribute"
	| "__UpdateListCallbacks"
>;

/** One `<list-item>` of a list on the main thread, made when Lynx first asks for it. */
export class Row {
	readonly id: number;
	/** The ops about what is in the row, unread; `null` while it is made. */
	waitingOps: RowOps[] | null = [];
	/** How much the first of them holds, and those after it: the row whole, and its changes. */
	private wholeSize = 0;
	private changesSize = 0;
	/** What Lynx reads of the row before it is made: the attributes that are set. */
	readonly attributes: Map<string, unknown> = new Map();
	/** The ids of what was made in the row, itself among them. */
	readonly made: Set<number> = new Set();
	list: List | undefined;
	element: EngineElement | undefined;
	/** Lynx asked for the row and hasn't handed it back: it points at the element. */
	isWithLynx = false;
	/** The background let go of the row. */
	isReleased = false;
	/** The background was asked to write the row whole, and hasn't yet. */
	isAwaited = false;

	constructor(id: number) {
		this.id = id;
	}

	/** Keeps `ops` until the row is made. Whether the changes kept have outgrown the row. */
	keep(ops: RowOps): boolean {
		if (this.waitingOps === null) return false;
		this.waitingOps.push(ops);
		if (this.waitingOps.length === 1) return false;
		if (this.wholeSize === 0) {
			this.wholeSize = sizeOf(this.waitingOps[0] ?? []);
		}
		this.changesSize += sizeOf(ops);
		return this.changesSize > this.wholeSize;
	}

	/** The row isn't made, and `ops` make all that is in it. */
	becomeWhole(ops: RowOps): void {
		this.waitingOps = [ops];
		this.wholeSize = 0;
		this.changesSize = 0;
		this.made.clear();
	}

	setAttribute(name: string, value: unknown): void {
		if (value === null) {
			this.attributes.delete(name);
		} else {
			this.attributes.set(name, value);
		}
		this.list?.attributeChanged(this);
	}
}

export interface ListDeps {
	/** Makes a row's elements. */
	make(row: Row): EngineElement;
	/** Lynx handed back a row, so there may be rows to let go of. */
	rowLeft(): void;
}

/**
 * One `<list>`. Lynx is told which rows there are, asks for each by its place as it comes near the
 * screen, and hands it back when it has left.
 */
export class List {
	private readonly lynx: ListLynx;
	private readonly deps: ListDeps;
	readonly element: EngineElement;
	/** The rows in the app's order. */
	readonly rows: Row[] = [];
	/** The rows as Lynx was last told, which it asks by place in. */
	private told: readonly Row[] = [];
	/** The rows that came, went or moved since. */
	private readonly moved = new Set<Row>();
	/** The rows with another attribute since. */
	private readonly changed = new Set<Row>();
	/** The rows with an element, by its unique id. */
	private readonly byUid = new Map<number, Row>();
	/** The rows with an element that are off screen, the one that left first before the others. */
	private readonly offScreen = new Set<Row>();
	/** Released rows Lynx has handed back since the last patch. */
	private handedBack: Row[] = [];

	constructor(lynx: ListLynx, rootUid: number, deps: ListDeps) {
		this.lynx = lynx;
		this.deps = deps;
		this.element = lynx.__CreateList(
			rootUid,
			(_list, listID, index, operationID) => this.askedForOne(listID, index, operationID),
			(_list, _listID, uid) => this.takeBack(uid),
			{},
			(_list, listID, indexes, operationIDs, _reuse, isAsync) => {
				this.askedForSeveral(listID, indexes, operationIDs, isAsync);
			},
		);
	}

	/** Puts `row` before `before`, or last. */
	insert(row: Row, before: Row | null): void {
		const index = before === null ? this.rows.length : this.rows.indexOf(before);
		this.rows.splice(index, 0, row);
		this.moved.add(row);
		row.list = this;
	}

	remove(row: Row): void {
		this.rows.splice(this.rows.indexOf(row), 1);
		this.moved.add(row);
	}

	attributeChanged(row: Row): void {
		this.changed.add(row);
	}

	/** Drops the element of a row the background let go of, once Lynx doesn't point at it. */
	release(row: Row): void {
		row.isReleased = true;
		if (!row.isWithLynx) {
			this.drop(row);
		}
	}

	/**
	 * Drops the released rows Lynx handed back. Not as it hands one back: it still sends the row's
	 * `nodedisappear` then (`decoupled_default_list_adapter.cc`, `OnEnqueueElement`).
	 *
	 * @workaround row-handed-back-early kind=lynx-gap delete-when="Lynx hands a row back after its `nodedisappear`"
	 */
	dropHandedBack(): void {
		for (const row of this.handedBack) {
			this.drop(row);
		}
		this.handedBack = [];
	}

	/**
	 * Tells Lynx what changed. It takes the removed places out of the old order first, then puts each
	 * new row at its place in the new one, and reads the rest by their new places.
	 */
	update(): void {
		const removeAction: number[] = [];
		for (const [index, row] of this.told.entries()) {
			if (this.moved.has(row)) {
				removeAction.push(index);
			}
		}
		const insertAction: object[] = [];
		const updateAction: object[] = [];
		for (const [index, row] of this.rows.entries()) {
			if (this.moved.has(row)) {
				// Lynx takes a size a row gets later only when the row came with one (`decoupled_adapter_helper.cc`).
				// @workaround late-row-size kind=lynx-bug delete-when="Lynx takes a size that a row gets later"
				const noSize = { "estimated-main-axis-size-px": -1 };
				insertAction.push({ position: index, ...noSize, ...Object.fromEntries(row.attributes) });
			} else if (this.changed.has(row)) {
				const attributes = { ...UNSET_ROW_ATTRIBUTES, ...Object.fromEntries(row.attributes) };
				updateAction.push({ from: index, to: index, flush: false, ...attributes });
			}
		}
		this.told = [...this.rows];
		this.moved.clear();
		this.changed.clear();
		this.lynx.__SetAttribute(this.element, "update-list-info", {
			insertAction,
			removeAction,
			updateAction,
		});
	}

	/**
	 * The rows to let go of: those off screen past a screenful. They go a screenful at a time, so that
	 * scrolling sends few messages.
	 */
	rowsToDrop(): Row[] {
		const onScreen = this.byUid.size - this.offScreen.size - this.handedBack.length;
		// Lynx also hands back a row with `recyclable={false}`, unless its new update animation is on
		// (`decoupled_linear_layout_manager.cc`).
		// @workaround recyclable-row kind=lynx-bug delete-when="Lynx never hands back a row with `recyclable={false}`"
		const rows = [...this.offScreen].filter((row) => {
			return !row.isAwaited && row.attributes.get("recyclable") !== false;
		});
		return rows.length > 2 * onScreen ? rows.slice(0, rows.length - onScreen) : [];
	}

	/** Drops the element of a row that is off screen; whether it was. */
	dropOffScreen(row: Row): boolean {
		if (row.isWithLynx) return false;
		this.drop(row);
		return true;
	}

	/** The list left the page. Lynx's element holds the callbacks, and they hold this. */
	end(): void {
		this.lynx.__UpdateListCallbacks(this.element, null, null, null);
	}

	private askedForOne(listID: number, index: number, operationID: number): number {
		const { element, uid } = this.give(index);
		const options = { triggerLayout: true, operationID, elementID: uid, listID };
		this.lynx.__FlushElementTree(element, options);
		return uid;
	}

	private askedForSeveral(
		listID: number,
		indexes: readonly number[],
		operationIDs: readonly number[],
		isAsync: boolean,
	): void {
		const elementIDs: number[] = [];
		for (const index of indexes) {
			const { element, uid } = this.give(index);
			elementIDs.push(uid);
			if (isAsync) {
				this.lynx.__FlushElementTree(element, { asyncFlush: true });
			}
		}
		const options = { triggerLayout: true, operationIDs, elementIDs, listID };
		this.lynx.__FlushElementTree(this.element, options);
	}

	/** The element of the row at `index`, made when this is the first time Lynx asks for it. */
	private give(index: number): { readonly element: EngineElement; readonly uid: number } {
		const row = this.told[index];
		if (row === undefined) throw new Error(`Lynx asked for row ${index} of ${this.told.length}.`);
		if (row.element === undefined) {
			row.element = this.deps.make(row);
			this.lynx.__AppendElement(this.element, row.element);
		}
		const uid = this.lynx.__GetElementUniqueID(row.element);
		this.byUid.set(uid, row);
		row.isWithLynx = true;
		this.offScreen.delete(row);
		return { element: row.element, uid };
	}

	private takeBack(uid: number): void {
		const row = this.byUid.get(uid);
		if (row === undefined) return;
		row.isWithLynx = false;
		if (row.isReleased) {
			this.handedBack.push(row);
		} else {
			this.offScreen.add(row);
			this.deps.rowLeft();
		}
	}

	private drop(row: Row): void {
		if (row.element === undefined) return;
		this.byUid.delete(this.lynx.__GetElementUniqueID(row.element));
		this.offScreen.delete(row);
		this.lynx.__RemoveElement(this.element, row.element);
		row.element = undefined;
	}
}

/** Roughly what ops take to keep: the characters of their texts, and one for anything else. */
function sizeOf(ops: RowOps): number {
	if ("read" in ops) return ops.size;
	let size = 0;
	for (const value of ops) {
		if (typeof value === "string") {
			size += value.length;
		} else if (Array.isArray(value)) {
			size += sizeOf(value);
		} else {
			size++;
		}
	}
	return size;
}
