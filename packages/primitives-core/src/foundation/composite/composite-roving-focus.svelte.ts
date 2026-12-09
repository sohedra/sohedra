import {
	CollectionStore,
	type DisabledIndices,
	findNonDisabledIndex,
	isIndexDisabled,
	isIndexOutOfBounds,
	type NavigableList,
} from "../collection/index.js";
import {
	Emitter,
	type KeyInput,
	type OrderService,
	type PlatformTypes,
	watch,
} from "../kernel/index.js";
import {
	getRovingStep,
	type ModifierKey,
	type RovingKeySource,
	type RovingOrientation,
} from "./composite-rules.js";

const ROOT_SHOWN = (): boolean => false;

/** What a roving tab stop reads, from its props function. */
export interface RovingFocusProps {
	/** Whether the text runs right to left: Left and Right swap. */
	readonly rtl: boolean;
	/** Whether the whole group is disabled: no item holds a tab stop. */
	readonly disabled: boolean;
	/** The axes the arrows move along. @default "both" */
	readonly orientation?: RovingOrientation | undefined;
	/** Whether the arrows wrap around the ends. @default true */
	readonly loopFocus?: boolean | undefined;
	/** Whether Home and End move to the first and last item. @default false */
	readonly homeAndEnd?: boolean | undefined;
	/**
	 * The indices navigation skips, decided by the component (Toolbar's items disabled and not
	 * focusable when disabled). Given one, items disabled only through `aria-disabled` stay reachable.
	 */
	readonly disabledIndices?: readonly number[] | undefined;
	/** Whether moving the pointer over an item focuses it (a menubar with a menu open). @default false */
	readonly highlightItemOnHover?: boolean | undefined;
}

/** What a roving tab stop is given once. */
export interface RovingFocusDeps<T extends PlatformTypes = PlatformTypes> {
	/** The platform's document order, which sorts the items. */
	readonly order: OrderService<T>;
	/** The modifier keys that don't stop the arrows while held. */
	readonly modifierKeys: readonly ModifierKey[];
}

/**
 * What an item of a composite widget registers (a toolbar's items, a group's toggles, a navigation
 * menu's links, which register none): a disabled item stays reachable only if focusable.
 */
export interface CompositeItemMetadata {
	/** Whether the item is disabled. */
	readonly disabled: boolean;
	/** Whether the item stays focusable while disabled. */
	readonly focusableWhenDisabled: boolean;
}

/** What a roving tab stop tells the platform. */
export type RovingFocusEvents = {
	/** Bring the item at this index into view: the active item, once the first items seed from it. */
	readonly reveal: number;
};

/**
 * A roving tab stop (RadioGroup's radios, Toolbar's items, ToggleGroup's toggles): its items register with `collection`; the highlighted
 * item holds the group's one tab stop, follows focus, and moves with the arrow keys (`keyDown`).
 * The first items seed it (`syncTabStop`), and later changes keep it on the same element.
 */
export class RovingFocus<T extends PlatformTypes = PlatformTypes, Metadata = unknown> {
	readonly #props: () => RovingFocusProps;
	readonly #modifierKeys: readonly ModifierKey[];
	#highlightedIndex = $state(0);
	// Bookkeeping nothing renders: whether the first items have seeded the highlight, and the
	// element that holds it, which later item changes follow.
	#seeded = false;
	#highlightedElement: T["element"] | null = null;
	#tabStopGuessed = false;
	#rootHidden: () => boolean = ROOT_SHOWN;

	/** The items, indexed by document order. */
	readonly collection: CollectionStore<T, Metadata>;
	/** What the platform shows: the item to bring into view. */
	readonly events = new Emitter<RovingFocusEvents>();

	/** Pure: reads no context. Builds its own collection on the platform's document order. */
	constructor(props: () => RovingFocusProps, deps: RovingFocusDeps<T>) {
		this.#props = props;
		this.#modifierKeys = deps.modifierKeys;
		this.collection = new CollectionStore<T, Metadata>({ order: deps.order });
	}

	/** The index of the item that holds the tab stop. */
	get highlightedIndex(): number {
		return this.#highlightedIndex;
	}

	/** Whether the text runs right to left. */
	get rtl(): boolean {
		return this.#props().rtl;
	}

	/** The axes the arrows move along. */
	get orientation(): RovingOrientation {
		return this.#props().orientation ?? "both";
	}

	/**
	 * The item's tab index: `0` for the highlighted item, `-1` for the others and for every item of
	 * a disabled group.
	 */
	tabIndex(index: number): 0 | -1 {
		return this.highlightedIndex === index && !this.#props().disabled ? 0 : -1;
	}

	/**
	 * Whether the pointer moving over the item at `index` focuses it: when items highlight on
	 * hover, unless it is `disabled` or already highlighted.
	 */
	highlightsOnHover(index: number, disabled: boolean): boolean {
		return (
			(this.#props().highlightItemOnHover ?? false) && !disabled && index !== this.highlightedIndex
		);
	}

	/**
	 * An enabled item asks, in render order, whether it holds the tab stop before it registers (on
	 * the server, and until hydration): only the first to ask does.
	 */
	guessTabStop = (): boolean => {
		const first = !this.#tabStopGuessed;
		this.#tabStopGuessed = true;
		return first;
	};

	/** Highlights the item at `index`: it took focus, or the component moves the tab stop. */
	highlight = (index: number): void => {
		this.#highlightedElement = this.collection.elementAt(index);
		this.#highlightedIndex = index;
	};

	/**
	 * A key on the roving tab stop: moves the highlight when it navigates, and returns the newly
	 * highlighted index, which the platform focuses (preventing the key's default and stopping its
	 * propagation), or `null`.
	 */
	keyDown = (input: KeyInput, source: RovingKeySource): number | null => {
		const props = this.#props();
		const index = getRovingStep(
			input,
			this.highlightedIndex,
			this.collection,
			{
				rtl: props.rtl,
				modifierKeys: this.#modifierKeys,
				orientation: props.orientation,
				loopFocus: props.loopFocus,
				homeAndEnd: props.homeAndEnd,
				disabledIndices: props.disabledIndices,
			},
			source,
		);
		if (index !== null) {
			this.highlight(index);
		}
		return index;
	};

	/**
	 * Moves the tab stop to the item that should hold it: the active item, else the highlighted one.
	 * A disabled pick gives it to the first item that can hold it; when none can, it stays, unless
	 * the group's root is hidden, where only the items hidden themselves count as hidden. Focus
	 * inside the group already put the highlight on the focused item, so a component calls it only
	 * while focus is elsewhere. Returns the active item's index, to bring into view, else `-1`.
	 */
	syncTabStop = (): number => {
		const list = this.collection;
		// The highlighted item left in this update: the items' change decides where the tab stop goes.
		if (this.#highlightedElement !== null && list.indexOf(this.#highlightedElement) === -1) {
			return -1;
		}
		const disabledIndices = this.#props().disabledIndices;
		let activeIndex = -1;
		for (let index = 0; index < list.size && activeIndex === -1; index += 1) {
			if (list.facts(index)?.active ?? false) {
				activeIndex = index;
			}
		}
		let nextIndex = activeIndex;
		const pick = activeIndex === -1 ? this.highlightedIndex : activeIndex;
		if (isIndexDisabled(list, pick, disabledIndices)) {
			nextIndex = getFallbackIndex(list, disabledIndices, -1);
			if (nextIndex === -1) {
				nextIndex = this.#rootHidden()
					? getFallbackIndex(ignoringAncestors(list), disabledIndices, activeIndex)
					: activeIndex;
			}
		}
		if (nextIndex !== -1) {
			this.highlight(nextIndex);
		}
		return activeIndex;
	};

	/**
	 * The items changed. The first items seed the highlight (`syncTabStop`); later changes keep it
	 * on the element that held it, or move it to an item that can hold the tab stop when that one
	 * is gone. Returns the active item's index to bring into view on seeding, else `-1`.
	 */
	syncItems(): number {
		const list = this.collection;
		if (list.size === 0) {
			return -1;
		}
		if (!this.#seeded) {
			this.#seeded = true;
			return this.syncTabStop();
		}
		const disabledIndices = this.#props().disabledIndices;
		const highlightedIndex = this.highlightedIndex;
		// Items added or removed around the highlighted one shift its index: the tab stop stays
		// with the element.
		const nextIndex = list.indexOf(this.#highlightedElement);
		if (nextIndex === -1) {
			// A replacement at the same index can keep the tab stop; a missing, hidden or disabled
			// one can't.
			const replacement = list.elementAt(highlightedIndex);
			if (replacement == null || isIndexDisabled(list, highlightedIndex, disabledIndices)) {
				this.highlight(getFallbackIndex(list, disabledIndices));
			} else {
				this.#highlightedElement = replacement;
			}
		} else if (nextIndex !== highlightedIndex) {
			this.highlight(nextIndex);
		}
		return -1;
	}

	/**
	 * The group's root mounted: `hidden` tells whether it is hidden, read when the tab stop is
	 * picked. Until then, and after the release it returns, the root counts as shown.
	 */
	attachRoot = (hidden: () => boolean): (() => void) => {
		this.#rootHidden = hidden;
		return () => {
			if (this.#rootHidden === hidden) {
				this.#rootHidden = ROOT_SHOWN;
			}
		};
	};

	/**
	 * The items' order, then the highlight following the items: the first items seed it, and an
	 * active item among them is revealed (`events`). Called once by the platform's root wiring.
	 */
	connect(): void {
		this.collection.connect();
		// The highlight follows the items: seeded by the first, kept on its element after.
		watch(
			() => this.collection.entries,
			() => {
				const revealIndex = this.syncItems();
				if (revealIndex !== -1) {
					this.events.emit("reveal", revealIndex);
				}
			},
		);
		// `disabledIndices` can resolve after the first items (Toolbar reads it from the items'
		// registrations): a default tab stop left on a skipped item moves to the first enabled one.
		watch(
			[() => this.#props().disabledIndices, () => this.highlightedIndex],
			([disabledIndices, highlightedIndex]) => {
				if (
					disabledIndices === undefined ||
					!this.#seeded ||
					!isIndexDisabled(this.collection, highlightedIndex, disabledIndices)
				) {
					return;
				}
				const firstEnabledIndex = findNonDisabledIndex(this.collection, -1, false, disabledIndices);
				if (!isIndexOutOfBounds(this.collection.size, firstEnabledIndex)) {
					this.highlight(firstEnabledIndex);
				}
			},
		);
	}
}

// The item that should hold the tab stop: the active item when it can take focus, else the first
// item that can. `defaultIndex` when none can: `0` keeps the index in range, so an item that
// becomes focusable takes the tab stop.
function getFallbackIndex(
	list: NavigableList,
	disabledIndices: DisabledIndices | undefined,
	defaultIndex = 0,
): number {
	let fallbackIndex = -1;
	for (let index = 0; index < list.size; index += 1) {
		const info = list.facts(index);
		if (info === undefined || isIndexDisabled(list, index, disabledIndices)) {
			continue;
		}
		if (info.active ?? false) {
			return index;
		}
		if (fallbackIndex === -1) {
			fallbackIndex = index;
		}
	}
	return fallbackIndex === -1 ? defaultIndex : fallbackIndex;
}

// The items as they would show with every ancestor shown: hidden only when hidden themselves.
function ignoringAncestors(list: NavigableList): NavigableList {
	return {
		size: list.size,
		facts: (index) => {
			const info = list.facts(index);
			return info && { ...info, hidden: info.hiddenItself ?? false };
		},
	};
}
