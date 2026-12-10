import { untrack } from "svelte";

import type { PlatformTypes } from "../kernel/index.js";
import type { CollectionStore } from "./collection-store.svelte.js";
import type { ItemInfo } from "./collection-types.js";

/** What an item's registration reads of its part. */
export interface CollectionItemProps<Metadata> {
	/** What the item registers beside its element; `null` for none. */
	readonly metadata: Metadata | null;
	/**
	 * A fixed index in place of the item's place in document order; a negative one leaves the item
	 * out of the list. Read when the item registers.
	 */
	readonly index?: number | undefined;
}

/** What an item's registration is given once. */
export interface CollectionItemDeps<T extends PlatformTypes, Metadata> {
	/** The collection the item registers with. */
	readonly collection: CollectionStore<T, Metadata>;
}

/**
 * One item's place in its collection, owned by the item's store: its index (guessed from render
 * order until its element registers, so the server and the first frame already know it), and its
 * element while registered. The item part created first keeps an element two parts render.
 */
export class CollectionItem<T extends PlatformTypes = PlatformTypes, Metadata = unknown> {
	readonly #props: () => CollectionItemProps<Metadata>;
	readonly #collection: CollectionStore<T, Metadata>;
	readonly #owner: number;
	readonly #guess: number;
	#element: T["element"] | null = $state.raw(null);

	/**
	 * The item's index: its fixed index (`-1` out of the list), else its place in document order,
	 * its guess until it registers.
	 */
	readonly index: number = $derived.by(() => {
		const fixed = this.#props().index;
		if (fixed !== undefined) {
			return fixed < 0 ? -1 : fixed;
		}
		const registered = this.#collection.indexOf(this.#element);
		return registered === -1 ? this.#guess : registered;
	});

	/** Pure: takes an owner number and an index guess from the collection, in render order. */
	constructor(props: () => CollectionItemProps<Metadata>, deps: CollectionItemDeps<T, Metadata>) {
		this.#props = props;
		this.#collection = deps.collection;
		this.#owner = deps.collection.createOwner();
		this.#guess = deps.collection.guessIndex();
	}

	/** The item's element, while registered. */
	get element(): T["element"] | null {
		return this.#element;
	}

	/**
	 * Registers `element`, whose facts the platform reads with `facts`. Call it again to register
	 * new metadata or a new fixed index. Returns the unregistration, which forgets the element only
	 * while it is this one.
	 */
	register = (element: T["element"], facts: () => ItemInfo): (() => void) => {
		this.#element = element;
		const { metadata, index } = this.#props();
		const unregister = this.#collection.register(element, { metadata, facts, index }, this.#owner);
		return () => {
			unregister();
			if (untrack(() => this.#element) === element) {
				this.#element = null;
			}
		};
	};
}
