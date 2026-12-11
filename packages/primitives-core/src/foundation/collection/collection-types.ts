import type { PlatformTypes, OrderService, Scheduler } from "../kernel/index.js";
import type { OrderedItems } from "./collection-ordered-items.svelte.js";

/**
 * What the platform knows about an item, asked when navigation or typeahead reads it (CSS can hide
 * or disable an item at any time).
 */
export interface ItemFacts {
	/** Whether the item isn't rendered visibly (skipped by navigation and typeahead). */
	readonly hidden: boolean;
	/**
	 * Whether the item is hidden itself, whatever its ancestors (web: its `hidden` attribute): what
	 * a roving tab stop counts while the whole group is hidden.
	 */
	readonly hiddenItself?: boolean | undefined;
	/** Whether the item is disabled natively or through `aria-disabled`. */
	readonly disabled: boolean;
	/**
	 * Whether the item is disabled natively (`:disabled` on the web): it can never take focus, so
	 * navigation skips it even where `aria-disabled` items stay reachable.
	 */
	readonly nativelyDisabled: boolean;
	/** The text typeahead matches: the item's label, else its text content. */
	readonly label: string | undefined;
	/**
	 * Whether the item is its component's active one (the checked radio, the selected tab): a roving
	 * tab stop moves to it unless it is disabled. Web: it has the active item's marker.
	 */
	readonly active?: boolean | undefined;
}

/** What an item registers with its collection. */
export interface CollectionRegistration<Metadata = unknown> {
	readonly metadata: Metadata | null;
	/** What the platform knows about the item, read when navigation or typeahead needs it. */
	readonly facts: () => ItemFacts;
	/**
	 * A fixed index in place of the item's place in document order (a virtualized list renders a
	 * window of its items); a negative one leaves the item out of the list.
	 */
	readonly index?: number | undefined;
}

/** A registered item at its index. */
export interface CollectionEntry<T extends PlatformTypes, Metadata = unknown> {
	readonly index: number;
	readonly element: T["element"];
	readonly registration: CollectionRegistration<Metadata>;
}

/** A list as navigation sees it: its length, and what the platform knows about each item. */
export interface NavigableList {
	readonly size: number;
	/** What is known about the item at `index`; `undefined` for a slot without an item. */
	facts(index: number): ItemFacts | undefined;
}

/** What a collection is given once. */
export interface OrderedItemsDeps<T extends PlatformTypes = PlatformTypes> {
	/** The platform's document order, which sorts the items. */
	readonly order: OrderService<T>;
}

export interface Owned<Metadata> {
	/** The order the owner was created in: the lowest keeps an element two items register. */
	readonly owner: number;
	readonly registration: CollectionRegistration<Metadata>;
}

export interface Snapshot<T extends PlatformTypes, Metadata> {
	readonly entries: readonly CollectionEntry<T, Metadata>[];
	readonly elements: readonly T["element"][];
	readonly indexByElement: ReadonlyMap<T["element"], number>;
	// The element at each index: fixed indices can leave an index without one.
	readonly byIndex: ReadonlyMap<number, T["element"]>;
	readonly size: number;
}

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
	readonly collection: OrderedItems<T, Metadata>;
}

/**
 * Indices navigation must treat as disabled, decided by the component: a list of them, or a
 * predicate. Given one, items disabled only through `aria-disabled` stay reachable.
 */
export type DisabledIndices = readonly number[] | ((index: number) => boolean);

/** How a step moves: backward or forward, and whether it wraps around the ends. */
export interface ListStepOptions {
	/** Whether the step moves toward the start. */
	readonly decrement: boolean;
	/** Whether a step past an end wraps to the other end. @default false */
	readonly loop?: boolean | undefined;
	/**
	 * With `loop`, whether a step past an end leaves the list (`-1`) before it wraps; a step from
	 * outside the list enters it at the far end. @default false
	 */
	readonly allowEscape?: boolean | undefined;
	/** The indices the step skips, decided by the component. */
	readonly disabledIndices?: DisabledIndices | undefined;
}

/** The axes a list's arrows move along. */
export type ListOrientation = "vertical" | "horizontal" | "both";

/** What a typeahead reads of its component, when a key is typed. */
export interface TypeaheadProps {
	/** Items typeahead skips, besides hidden and natively disabled ones. */
	readonly disabledIndices?: DisabledIndices | undefined;
	/** Called with whether a typing session is in progress (a Space then continues it). */
	readonly onTyping?: ((typing: boolean) => void) | undefined;
}

/** What a typeahead is given once. */
export interface TypeaheadDeps {
	/** The platform's scheduler, which ends a session after a pause. */
	readonly scheduler: Scheduler;
}

/** What a typeahead keypress reads of its list. */
export interface TypeaheadList extends NavigableList {
	/** The highlighted index. */
	readonly activeIndex: number | null;
	/** The selected index, where the list has one. */
	readonly selectedIndex: number | null;
	/** Whether the list's popup is open. */
	readonly open: boolean;
}

/** What a keypress did: whether the platform stops the event, and the index it matched. */
export interface TypeaheadResult {
	readonly stop: boolean;
	readonly match: number | null;
}
