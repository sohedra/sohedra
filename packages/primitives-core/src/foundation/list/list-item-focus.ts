import type { PlatformTypes } from "../kernel/index.js";
import type { ListItemFocusDeps } from "./list-types.js";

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
