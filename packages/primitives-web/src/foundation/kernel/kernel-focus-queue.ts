// Focus on the next frame, one pending focus per element: a newer request for the same element
// cancels the older, and requests for other elements stay.

import { webScheduler } from "./kernel-platform.js";
import type { FocusableElement } from "./kernel-tabbable.js";

interface EnqueueFocusOptions {
	/** Whether focusing doesn't scroll the element into view. */
	preventScroll?: boolean | undefined;
	/** Whether to focus at once instead of on the next frame. */
	sync?: boolean | undefined;
	/** Decides, when the frame runs, whether focus should still move. */
	shouldFocus?: (() => boolean) | undefined;
}

// The pending request of each element.
const pending = new WeakMap<FocusableElement, () => void>();

// A frame of its own, outside the scheduler's shared one: a queued focus waits for no other
// frame work.
function requestOwnFrame(callback: () => void): () => void {
	if (typeof globalThis.requestAnimationFrame !== "function") {
		return webScheduler.frame(callback);
	}
	const handle = globalThis.requestAnimationFrame(() => callback());
	return () => globalThis.cancelAnimationFrame(handle);
}

/** Focuses `element` on the next frame (one pending focus per element), or now with `sync`. */
export function enqueueFocus(
	element: FocusableElement | null | undefined,
	options: EnqueueFocusOptions = {},
): () => void {
	const { preventScroll = false, sync = false, shouldFocus } = options;
	if (element) {
		pending.get(element)?.();
		pending.delete(element);
	}

	function exec() {
		if (shouldFocus && !shouldFocus()) {
			return;
		}
		element?.focus({ preventScroll });
	}

	if (sync) {
		exec();
		return () => {};
	}
	if (!element) {
		return () => {};
	}
	const cancel = requestOwnFrame(() => {
		pending.delete(element);
		exec();
	});
	pending.set(element, cancel);
	return () => {
		if (pending.get(element) === cancel) {
			cancel();
			pending.delete(element);
		}
	};
}
