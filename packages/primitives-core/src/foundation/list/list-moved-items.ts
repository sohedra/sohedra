import { type PlatformTypes, watch } from "../kernel/index.js";
import type { ListMovedItemsDeps } from "./list-types.js";

/**
 * Knows the highlighted and the selected item of an open list again once the app put its items in another order.
 * The highlight goes with its item: a key presses the item that has focus, which goes with it too. A list that
 * keeps focus outside its items has its own rules.
 */
export class ListMovedItems<T extends PlatformTypes = PlatformTypes> {
	readonly #deps: ListMovedItemsDeps<T>;
	// Bookkeeping nothing renders: the items, and the index the highlight was left at.
	#highlighted: T["element"] | null = null;
	#highlightedIndex: number | null = null;
	#selected: T["element"] | null = null;

	/** Pure: reads no context. */
	constructor(deps: ListMovedItemsDeps<T>) {
		this.#deps = deps;
	}

	/**
	 * Whether the item at the new `selectedIndex` is the one that was selected before. The arrows go on from it
	 * while nothing is highlighted.
	 */
	selectionMoved(selectedIndex: number | null): boolean {
		const { popup, cursor, virtual } = this.#deps;
		const item = popup.collection.elementAt(selectedIndex);
		if (item === null || item !== this.#selected || virtual()) {
			this.#selected = item;
			return false;
		}
		if (popup.activeIndex === null) {
			cursor.index = selectedIndex ?? -1;
		}
		return true;
	}

	#follow(): void {
		const { popup, cursor } = this.#deps;
		const index = popup.collection.indexOf(this.#highlighted);
		if (index !== -1 && index !== popup.activeIndex) {
			cursor.index = index;
			popup.navigate(index, undefined, undefined);
		}
	}

	/** Follows the highlighted item. Called once by the list's navigation. */
	connect(): void {
		const { popup, virtual } = this.#deps;
		watch.pre([() => popup.activeIndex, () => popup.collection.elements], ([activeIndex]) => {
			// The index as this left it: only the items changed.
			const isKept = activeIndex !== null && activeIndex === this.#highlightedIndex;
			if (isKept && popup.open && !virtual()) {
				this.#follow();
			}
			this.#highlightedIndex = popup.activeIndex;
			this.#highlighted = popup.collection.elementAt(popup.activeIndex);
		});
	}
}
