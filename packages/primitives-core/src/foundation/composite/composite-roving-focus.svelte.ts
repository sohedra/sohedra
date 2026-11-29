import {
	CollectionStore,
	findNonDisabledIndex,
	isIndexDisabled,
	isIndexOutOfBounds,
	type NavigableList,
	type OrderObserver,
} from "../collection/index.js";
import { type KeyInput, type OrderService, type PlatformTypes, watch } from "../kernel/index.js";
import { getRovingStep, type ModifierKey, type RovingKeySource } from "./composite-rules.js";

/** What a roving tab stop reads, from its props function. */
export interface RovingFocusProps {
	/** Whether the text runs right to left: Left and Right swap. */
	readonly rtl: boolean;
	/** Whether the whole group is disabled: no item holds a tab stop. */
	readonly disabled: boolean;
}

/** What a roving tab stop is given once. */
export interface RovingFocusDeps<T extends PlatformTypes = PlatformTypes> {
	/** The platform's document order, which sorts the items. */
	readonly order: OrderService<T>;
	/** The modifier keys that don't stop the arrows while held. */
	readonly modifierKeys: readonly ModifierKey[];
}

/** What the platform gives the items' lifetime: how it watches their order, how it shows one. */
export interface RovingItemsView<T extends PlatformTypes> {
	/** Watches the items' order; none on a platform that can't observe its tree. */
	readonly observe?: OrderObserver<T> | undefined;
	/** Brings the item at `index` into view: the active item, once the first items seed from it. */
	readonly reveal?: ((index: number) => void) | undefined;
}

/**
 * A roving tab stop (RadioGroup's radios): its items register with `collection`; the highlighted
 * item holds the group's one tab stop, follows focus, and moves with the arrow keys (`keyDown`).
 * The first items seed it from the active item, and later changes keep it on the same element.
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

	/** The items, indexed by document order. */
	readonly collection: CollectionStore<T, Metadata>;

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

	/**
	 * The item's tab index: `0` for the highlighted item, `-1` for the others and for every item of
	 * a disabled group.
	 */
	tabIndex(index: number): 0 | -1 {
		return this.highlightedIndex === index && !this.#props().disabled ? 0 : -1;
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
		const index = getRovingStep(
			input,
			this.highlightedIndex,
			this.collection,
			{ rtl: this.rtl, modifierKeys: this.#modifierKeys },
			source,
		);
		if (index !== null) {
			this.highlight(index);
		}
		return index;
	};

	/**
	 * The items changed. The first items seed the highlight from the active item (or move it off a
	 * disabled one); later changes keep it on the element that held it, or move it to an item that
	 * can hold the tab stop when that one is gone. Returns the active item's index to bring into
	 * view on seeding, else `-1`.
	 */
	syncItems(): number {
		const list = this.collection;
		if (list.size === 0) {
			return -1;
		}
		const highlightedIndex = this.highlightedIndex;
		if (this.#seeded) {
			// Items added or removed around the highlighted one shift its index: the tab stop stays
			// with the element.
			const nextIndex = list.indexOf(this.#highlightedElement);
			if (nextIndex === -1) {
				// A replacement at the same index can keep the tab stop; a missing, hidden or disabled
				// one can't.
				const replacement = list.elementAt(highlightedIndex);
				if (replacement == null || isIndexDisabled(list, highlightedIndex)) {
					this.highlight(getFallbackIndex(list));
				} else {
					this.#highlightedElement = replacement;
				}
			} else if (nextIndex !== highlightedIndex) {
				this.highlight(nextIndex);
			}
			return -1;
		}
		this.#seeded = true;
		const active = list.entries.find((entry) => list.facts(entry.index)?.active ?? false);
		if (active) {
			this.highlight(active.index);
			return active.index;
		}
		if (isIndexDisabled(list, highlightedIndex)) {
			// A disabled item shouldn't hold the only tab stop. With every item disabled, it stays.
			const firstEnabledIndex = findNonDisabledIndex(list, -1, false);
			if (!isIndexOutOfBounds(list.size, firstEnabledIndex)) {
				this.highlight(firstEnabledIndex);
			}
		}
		return -1;
	}

	/**
	 * The items' order, then the highlight following the items: the first items seed it, and
	 * `view.reveal` brings the active item into view. Called once by the platform's root wiring.
	 */
	connectItems(view: RovingItemsView<T>): void {
		if (view.observe) {
			this.collection.connectOrder(view.observe);
		}
		// The highlight follows the items: seeded by the first, kept on its element after.
		watch(
			() => this.collection.entries,
			() => {
				const revealIndex = this.syncItems();
				if (revealIndex !== -1) {
					view.reveal?.(revealIndex);
				}
			},
		);
	}
}

// The item that should hold the tab stop: the active item when it can take focus, else the first
// item that can. `0` when none can, so the index stays in range and an item that becomes
// focusable takes the tab stop.
function getFallbackIndex(list: NavigableList): number {
	let fallbackIndex = -1;
	for (let index = 0; index < list.size; index += 1) {
		const info = list.facts(index);
		if (info === undefined || isIndexDisabled(list, index)) {
			continue;
		}
		if (info.active ?? false) {
			return index;
		}
		if (fallbackIndex === -1) {
			fallbackIndex = index;
		}
	}
	return Math.max(fallbackIndex, 0);
}
