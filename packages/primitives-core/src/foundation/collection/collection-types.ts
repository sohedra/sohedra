import type { PlatformTypes } from "../kernel/index.js";

/**
 * What the platform knows about an item, asked when navigation or typeahead reads it (CSS can hide
 * or disable an item at any time).
 */
export interface ItemInfo {
	/** Whether the item isn't rendered visibly (skipped by navigation and typeahead). */
	readonly hidden: boolean;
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
	 * Whether the item is its component's active one (the checked radio): a roving tab stop starts
	 * on it. Web: it has the active item's marker.
	 */
	readonly active?: boolean | undefined;
}

/**
 * Watches registered elements for a change of order without a registration (a keyed list
 * reordering its nodes) and calls `moved` once it sees one. Returns the stop. A platform that
 * can't observe its tree passes none, and the order then follows the next registration.
 */
export type OrderObserver<T extends PlatformTypes = PlatformTypes> = (
	elements: readonly T["element"][],
	moved: () => void,
) => () => void;

/** What an item registers with its collection. */
export interface CollectionRegistration<Metadata = unknown> {
	readonly metadata: Metadata | null;
	/** What the platform knows about the item, read when navigation or typeahead needs it. */
	readonly facts: () => ItemInfo;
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
	facts(index: number): ItemInfo | undefined;
}
