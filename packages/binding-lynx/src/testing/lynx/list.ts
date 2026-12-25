import type {
	ComponentAtIndex,
	ComponentAtIndexes,
	EnqueueComponent,
	FlushOptions,
	EngineElement,
} from "../../main-thread/lynx/element-functions.ts";
import type { TestElement } from "./engine.ts";

/** The callbacks a list asks for its rows through. */
export interface ListCallbacks {
	readonly one: ComponentAtIndex | null;
	readonly takeBack: EnqueueComponent | null;
	readonly several: ComponentAtIndexes | null | undefined;
}

/** A row as Lynx keeps it, by its key, whether it has an element or not. */
interface Holder {
	readonly key: string;
	index: number;
	element: TestElement | undefined;
	/** It moved: it is asked for again. */
	isDirty: boolean;
	isRemoved: boolean;
}

type RowInfo = Readonly<Record<string, unknown>>;

interface ListInfo {
	readonly insertAction: readonly RowInfo[];
	readonly removeAction: readonly number[];
	readonly updateAction: readonly RowInfo[];
}

/**
 * Lynx's list container (`core/list/decoupled_list_adapter.cc`, `decoupled_default_list_adapter.cc`):
 * it takes the new rows at a flush, asks for those on screen, then hands back the removed ones and
 * those off screen. Where it would show a wrong row or touch a freed one, this throws.
 */
export class TestList {
	callbacks: ListCallbacks;
	/** Asks for several rows at once, as the list does with a batch render strategy. */
	asksForSeveral = false;
	/** Hands back rows with `recyclable={false}` too, as the list does with an update animation. */
	handsBackAll = false;
	/** How many rows were asked for. */
	asked = 0;
	/** How many times it was told of changed rows. */
	told = 0;
	/** What the list reads of each row, by key. */
	readonly toldOf: Map<string, RowInfo> = new Map();
	private readonly element: TestElement;
	private keys: string[] = [];
	private readonly holders = new Map<string, Holder>();
	private readonly waiting: ListInfo[] = [];
	private readonly binding = new Map<number, Holder>();
	private nextOperation = 1;
	private first = 0;
	private count: number;

	constructor(element: TestElement, callbacks: ListCallbacks, rowsOnScreen: number) {
		this.element = element;
		this.callbacks = callbacks;
		this.count = rowsOnScreen;
	}

	/** The rows on screen, in order. */
	get shown(): TestElement[] {
		return this.onScreen().flatMap(({ element }) => (element === undefined ? [] : [element]));
	}

	/** The keys of every row, in order. */
	get rowKeys(): readonly string[] {
		return this.keys;
	}

	/** Puts `count` rows from the `first` on screen. */
	scrollTo(first: number, count: number): void {
		this.first = first;
		this.count = count;
		this.layOut();
	}

	/** Takes `update-list-info`, which the next layout reads. */
	tell(rows: unknown): void {
		// Boundary: the attribute's value is what `List.update` made.
		this.waiting.push(rows as ListInfo);
		this.told++;
	}

	layOut(): void {
		for (const changes of this.waiting.splice(0)) {
			this.take(changes);
		}
		this.ask(this.onScreen().filter((holder) => holder.isDirty || holder.element === undefined));
		for (const holder of [...this.holders.values()].filter((each) => each.isRemoved)) {
			this.handBack(holder);
			this.holders.delete(holder.key);
		}
		const shown = new Set(this.onScreen());
		for (const holder of this.holders.values()) {
			const stays = !this.handsBackAll && this.toldOf.get(holder.key)?.["recyclable"] === false;
			if (!shown.has(holder) && !stays) {
				this.handBack(holder);
			}
		}
	}

	/** A flush said which rows it made. */
	finish({ operationID, elementID, operationIDs, elementIDs }: FlushOptions): void {
		const operations = operationIDs ?? (operationID === undefined ? [] : [operationID]);
		const uids = elementIDs ?? (elementID === undefined ? [] : [elementID]);
		for (const [index, operation] of operations.entries()) {
			const holder = this.binding.get(operation);
			const element = this.element.children.find(({ uid }) => uid === uids[index]);
			if (holder === undefined) throw new Error(`No row waits for the operation ${operation}`);
			if (element === undefined) throw new Error(`The list doesn't hold the row ${holder.key}`);
			for (const other of this.holders.values()) {
				if (other.element === element) {
					throw new Error(`The rows ${other.key} and ${holder.key} have one element`);
				}
			}
			this.binding.delete(operation);
			holder.element = element;
			holder.isDirty = false;
		}
	}

	private onScreen(): Holder[] {
		return this.keys
			.slice(this.first, this.first + this.count)
			.flatMap((key) => this.holders.get(key) ?? []);
	}

	private take({ insertAction, removeAction, updateAction }: ListInfo): void {
		for (const index of removeAction) {
			const holder = this.holders.get(this.keys[index] ?? "");
			if (holder === undefined) throw new Error(`No row ${index} to remove`);
			holder.isRemoved = true;
			this.toldOf.delete(holder.key);
		}
		this.keys = this.keys.filter((key) => this.holders.get(key)?.isRemoved === false);
		for (const row of insertAction) {
			const key = row["item-key"];
			const position = Number(row["position"]);
			if (typeof key !== "string" || key === "") throw new Error("A row has no item-key");
			if (position > this.keys.length) throw new Error(`No place ${position} for ${key}`);
			if (this.keys.includes(key)) throw new Error(`Two rows have the key ${key}`);
			this.keys.splice(position, 0, key);
			this.toldOf.set(key, row);
		}
		for (const row of updateAction) {
			const key = this.keys[Number(row["from"])];
			if (key === undefined || key !== row["item-key"]) {
				throw new Error(`The row ${String(key)} changed its key`);
			}
			this.toldOf.set(key, row);
		}
		for (const [index, key] of this.keys.entries()) {
			const holder = this.holders.get(key);
			if (holder === undefined) {
				const added = { key, index, element: undefined, isDirty: false, isRemoved: false };
				this.holders.set(key, added);
				continue;
			}
			holder.index = index;
			if (holder.isRemoved) {
				holder.isRemoved = false;
				holder.isDirty = true;
			}
		}
	}

	private ask(holders: readonly Holder[]): void {
		const operations: number[] = [];
		for (const holder of holders) {
			this.handBack(holder);
			const operation = this.nextOperation++;
			operations.push(operation);
			this.binding.set(operation, holder);
			this.asked++;
			if (!this.asksForSeveral) {
				const uid = this.callbacks.one?.(
					this.engineElement(),
					this.element.uid,
					holder.index,
					operation,
					false,
				);
				if (uid !== holder.element?.uid) throw new Error(`The row ${holder.key} wasn't flushed`);
			}
		}
		if (this.asksForSeveral && holders.length > 0) {
			const indexes = holders.map(({ index }) => index);
			const { uid } = this.element;
			this.callbacks.several?.(this.engineElement(), uid, indexes, operations, false, true);
		}
		if (this.binding.size > 0) throw new Error("The list waits for a row that didn't come");
	}

	/** Lynx still sends the row's `nodedisappear` after the callback. */
	private handBack(holder: Holder): void {
		const { element } = holder;
		if (element === undefined) return;
		holder.element = undefined;
		this.callbacks.takeBack?.(this.engineElement(), this.element.uid, element.uid);
		if (element.parent !== this.element) {
			throw new Error(`The row ${holder.key} was freed while Lynx pointed at it`);
		}
	}

	private engineElement(): EngineElement {
		// Boundary: the test engine's elements stand in for Lynx's.
		return this.element as unknown as EngineElement;
	}
}
