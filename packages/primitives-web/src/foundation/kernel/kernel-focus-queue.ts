// Focus on the next frame, one pending focus per page: a newer request cancels the older.

import { webScheduler } from "./kernel-platform.js";
import type { FocusableElement } from "./kernel-tabbable.js";

interface EnqueueFocusOptions {
	/** Whether focusing doesn't scroll the element into view. */
	preventScroll?: boolean | undefined;
	/** Whether to focus at once instead of on the next frame. */
	sync?: boolean | undefined;
	/** Decides, when the frame runs, whether focus should still move. */
	shouldFocus?: (() => boolean) | undefined;
	/**
	 * Whether this is a popup's initial focus: a later one replaces it, but it doesn't count as a
	 * newer request that another opening's initial focus stands down for.
	 */
	initial?: boolean | undefined;
}

let pending: (() => void) | undefined;
let requests = 0;

// A frame of its own, outside the scheduler's shared one. A handle is canceled only through the
// `requestAnimationFrame` that gave it: a stand-in's handle (a test's), canceled natively, would
// cancel another frame.
function requestOwnFrame(callback: () => void): () => void {
	if (typeof globalThis.requestAnimationFrame !== "function") {
		return webScheduler.frame(callback);
	}
	const request = globalThis.requestAnimationFrame;
	let canceled = false;
	const handle = request(() => {
		if (!canceled) {
			callback();
		}
	});
	return () => {
		canceled = true;
		if (globalThis.requestAnimationFrame === request) {
			globalThis.cancelAnimationFrame(handle);
		}
	};
}

/** Focuses `element` on the next frame (one pending focus at a time), or now with `sync`. */
export function enqueueFocus(
	element: FocusableElement | null | undefined,
	options: EnqueueFocusOptions = {},
): () => void {
	const { preventScroll = false, sync = false, shouldFocus, initial = false } = options;
	if (!initial) {
		requests += 1;
	}
	pending?.();
	pending = undefined;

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
	const cancel = requestOwnFrame(exec);
	pending = cancel;
	return () => {
		if (pending === cancel) {
			cancel();
			pending = undefined;
		}
	};
}

/**
 * How many focuses other than a popup's initial focus were requested on the page so far: a caller
 * compares two reads to tell.
 */
export function focusRequestCount(): number {
	return requests;
}
