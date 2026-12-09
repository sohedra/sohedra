import type { PlatformTypes, Scheduler } from "../kernel/index.js";
import type { ListCursor, ListFocus, ListPopupView } from "./list-types.js";

/** What an item focus is given once, by the list navigation that owns it. */
export interface ListItemFocusDeps<T extends PlatformTypes> {
	/** The popup the list belongs to, whose collection holds the items. */
	readonly popup: ListPopupView<T>;
	/** The platform's scheduler: a deferred focus waits a frame. */
	readonly scheduler: Scheduler;
	/** How the platform moves focus to an item and brings it into view. */
	readonly focus: ListFocus<T>;
	/** The navigation's cursor: the index to focus, and how. */
	readonly cursor: ListCursor;
	/** Whether focus stays outside the items (a filter input): nothing is focused, only scrolled. */
	readonly virtual: () => boolean;
}

/**
 * A list navigation's move of focus to the highlighted item: at once or on the next frame, then
 * scrolled into view after a key (or when asked). A newer move supersedes a deferred one.
 */
export class ListItemFocus<T extends PlatformTypes = PlatformTypes> {
	readonly #deps: ListItemFocusDeps<T>;
	// Bookkeeping nothing renders: the deferred focus.
	#cancelFrame: (() => void) | null = null;

	/** Pure: reads no context. */
	constructor(deps: ListItemFocusDeps<T>) {
		this.#deps = deps;
	}

	/** Moves focus to the item at the cursor's index. */
	run = (): void => {
		// A synchronous navigation supersedes a deferred focus from an earlier update.
		this.cancel();
		const { focus, cursor, popup, scheduler } = this.#deps;
		const items = popup.collection;
		const virtual = this.#deps.virtual();
		// A newer item focus replaces the one the list queued before it, which would land late.
		const runFocus = (item: T["element"]) => {
			if (virtual) {
				return;
			}
			cursor.cancelQueuedFocus?.();
			cursor.cancelQueuedFocus = focus.focusItem(item, cursor.forceSyncFocus);
		};
		const initialItem = items.elementAt(cursor.index);
		const forceScrollIntoView = cursor.forceScrollIntoView;
		if (initialItem) {
			runFocus(initialItem);
		}
		const afterFocus = () => {
			const waitedItem = items.elementAt(cursor.index) || initialItem;
			if (!waitedItem) {
				return;
			}
			if (!initialItem) {
				runFocus(waitedItem);
			}
			if (forceScrollIntoView || !cursor.pointerModality) {
				focus.scrollItem(waitedItem);
			}
		};
		if (cursor.forceSyncFocus) {
			afterFocus();
		} else {
			this.#cancelFrame = scheduler.frame(afterFocus);
		}
	};

	/** Drops the deferred focus. */
	cancel = (): void => {
		this.#cancelFrame?.();
		this.#cancelFrame = null;
	};
}
