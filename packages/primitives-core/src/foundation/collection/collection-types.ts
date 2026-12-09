import type { PlatformTypes } from "../kernel/index.js";

/**
 * What the platform knows about an item, asked when navigation or typeahead reads it (CSS can hide
 * or disable an item at any time).
 */
export interface ItemInfo {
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
	readonly facts: () => ItemInfo;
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
	facts(index: number): ItemInfo | undefined;
}
