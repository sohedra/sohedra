import { untrack } from "svelte";

import type { OrderService, PlatformTypes } from "../kernel/index.js";
import type {
	CollectionEntry,
	CollectionRegistration,
	ItemInfo,
	NavigableList,
} from "./collection-types.js";

/** What a collection is given once. */
export interface CollectionStoreDeps<T extends PlatformTypes = PlatformTypes> {
	/** The platform's document order, which sorts the items. */
	readonly order: OrderService<T>;
}

interface Owned<Metadata> {
	/** The order the owner was created in: the lowest keeps an element two items register. */
	readonly owner: number;
	readonly registration: CollectionRegistration<Metadata>;
}

interface Snapshot<T extends PlatformTypes, Metadata> {
	readonly entries: readonly CollectionEntry<T, Metadata>[];
	readonly elements: readonly T["element"][];
	readonly indexByElement: ReadonlyMap<T["element"], number>;
	// The element at each index: fixed indices can leave an index without one.
	readonly byIndex: ReadonlyMap<number, T["element"]>;
	readonly size: number;
}

function sameEntries<T extends PlatformTypes, Metadata>(
	a: Snapshot<T, Metadata>,
	b: Snapshot<T, Metadata>,
): boolean {
	return (
		a.entries.length === b.entries.length &&
		a.entries.every(
			(entry, index) =>
				entry.index === b.entries[index]!.index &&
				entry.element === b.entries[index]!.element &&
				entry.registration === b.entries[index]!.registration,
		)
	);
}

/**
 * The items of a list: each registers its element while it is mounted, and its index is its
 * position in document order, or the fixed index it registers with (the others fill the indices
 * around it). A registration bumps a version the ordered snapshot is derived from,
 * so readers of an item's index re-run once per change, after the items of one update have all
 * registered. A move without a registration (a keyed list reordering its nodes) is noticed by the
 * platform's order observer, while the store that owns the collection is connected.
 */
export class CollectionStore<
	T extends PlatformTypes = PlatformTypes,
	Metadata = unknown,
> implements NavigableList {
	// 1. Inputs
	readonly #order: OrderService<T>;

	// 2. Owned objects
	// Registrations by element, each element's by owner order: what the snapshot is derived from.
	readonly #map = new Map<T["element"], Owned<Metadata>[]>();
	#version = $state(0);
	#nextOwner = 0;
	#nextGuess = 0;
	// The last snapshot, kept while a change leaves the items as they were, so readers of `entries`
	// re-run only on a real change. A re-run with older values costs a new identity, never a wrong
	// answer.
	#last: Snapshot<T, Metadata> | null = null;

	// 3. State
	readonly #snapshot: Snapshot<T, Metadata> = $derived.by(() => {
		// The plain map of registrations isn't reactive: each registration and invalidation bumps it.
		void this.#version;
		const next = this.#takeSnapshot();
		const last = this.#last;
		if (last && sameEntries(last, next)) {
			return last;
		}
		this.#last = next;
		return next;
	});

	constructor(deps: CollectionStoreDeps<T>) {
		this.#order = deps.order;
	}

	/** The registered items in document order. It keeps its identity until an item changes. */
	get entries(): readonly CollectionEntry<T, Metadata>[] {
		return this.#snapshot.entries;
	}

	/** The registered elements in index order: by index, unless fixed indices leave gaps. */
	get elements(): readonly T["element"][] {
		return this.#snapshot.elements;
	}

	/** The number of indices: the items, and the gaps fixed indices leave. */
	get size(): number {
		return this.#snapshot.size;
	}

	/** The index of `element`, or `-1` while it isn't registered. */
	indexOf(element: T["element"] | null | undefined): number {
		return element == null ? -1 : (this.#snapshot.indexByElement.get(element) ?? -1);
	}

	/** The element at `index`, if any. */
	elementAt(index: number | null | undefined): T["element"] | null {
		return index == null || index < 0 ? null : (this.#snapshot.byIndex.get(index) ?? null);
	}

	/** What the platform knows about the item at `index` now. */
	facts(index: number): ItemInfo | undefined {
		return this.#registrationAt(index)?.facts();
	}

	/** The label typeahead matches for the item at `index`. */
	label(index: number): string | undefined {
		return this.facts(index)?.label;
	}

	/** The metadata the item at `index` registered with. */
	metadata(index: number): Metadata | null {
		return this.#registrationAt(index)?.metadata ?? null;
	}

	#registrationAt(index: number): CollectionRegistration<Metadata> | undefined {
		const element = this.elementAt(index);
		return element == null ? undefined : this.#map.get(element)?.[0]!.registration;
	}

	// 4. Intents
	/**
	 * An item's index before it registers (on the server, and until its element mounts): the order
	 * the items ask in, which is render order. Each call takes the next index.
	 */
	guessIndex = (): number => {
		const index = this.#nextGuess;
		this.#nextGuess += 1;
		return index;
	};

	/** A new item's owner number, after every owner created before it. */
	createOwner = (): number => {
		const owner = this.#nextOwner;
		this.#nextOwner += 1;
		return owner;
	};

	/**
	 * Registers `element` for `owner`, replacing that owner's earlier registration. When two owners
	 * register one element (an item part rendered by another's `render` snippet), the owner created
	 * first keeps it. Returns the unregistration, which leaves a newer registration alone.
	 */
	register = (
		element: T["element"],
		registration: CollectionRegistration<Metadata>,
		owner: number,
	): (() => void) => {
		// Items register from their effects and attachments.
		untrack(() => {
			const next = (this.#map.get(element) ?? []).filter((entry) => entry.owner !== owner);
			let at = 0;
			while (at < next.length && next[at]!.owner < owner) {
				at += 1;
			}
			next.splice(at, 0, { owner, registration });
			this.#map.set(element, next);
			this.#version += 1;
		});
		return () => {
			untrack(() => {
				const owned = this.#map.get(element);
				const at = owned ? owned.findIndex((entry) => entry.owner === owner) : -1;
				if (!owned || at === -1 || owned[at]!.registration !== registration) {
					return;
				}
				if (owned.length === 1) {
					this.#map.delete(element);
				} else {
					this.#map.set(element, owned.slice(0, at).concat(owned.slice(at + 1)));
				}
				this.#version += 1;
			});
		};
	};

	/** The items' order may have changed without a registration: they are sorted again. */
	invalidate = (): void => {
		// An order observer may report a move while it starts, inside `connect`'s effect.
		untrack(() => {
			this.#version += 1;
		});
	};

	// 5. Lifetime
	/**
	 * Keeps the order when items move without remounting, where the platform observes its tree.
	 * Called once by the store that owns the collection, from its own `connect()`.
	 */
	connect(): void {
		const observe = this.#order.observe;
		if (!observe) {
			return;
		}
		// The observer follows the registered elements, and stops when they change or the part goes.
		$effect(() => {
			// The version too: an invalidation that leaves the items as they were keeps `entries`,
			// and the observer it stopped must come back.
			void this.#version;
			const entries = this.entries;
			if (entries.length < 2) {
				return;
			}
			const elements = untrack(() => entries.map((entry) => entry.element));
			return observe(elements, this.invalidate);
		});
	}

	#takeSnapshot(): Snapshot<T, Metadata> {
		const sorted: { element: T["element"]; registration: CollectionRegistration<Metadata> }[] = [];
		const entries: CollectionEntry<T, Metadata>[] = [];
		const reserved = new Set<number>();
		this.#map.forEach((owned, element) => {
			const registration = owned[0]!.registration;
			const fixed = registration.index;
			if (fixed === undefined) {
				sorted.push({ element, registration });
			} else if (fixed >= 0) {
				reserved.add(fixed);
				entries.push({ index: fixed, element, registration });
			}
		});
		sorted.sort((a, b) => this.#order.compare(a.element, b.element));
		// The items in document order take the indices the fixed ones leave.
		let next = 0;
		for (const { element, registration } of sorted) {
			while (reserved.has(next)) {
				next += 1;
			}
			entries.push({ index: next, element, registration });
			next += 1;
		}
		entries.sort((a, b) => a.index - b.index);
		const elements: T["element"][] = [];
		const indexByElement = new Map<T["element"], number>();
		const byIndex = new Map<number, T["element"]>();
		for (const { index, element } of entries) {
			elements.push(element);
			indexByElement.set(element, index);
			byIndex.set(index, element);
		}
		const size = entries.length === 0 ? 0 : entries[entries.length - 1]!.index + 1;
		return { entries, elements, indexByElement, byIndex, size };
	}
}
