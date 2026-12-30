import type { PressAndHoldListeners } from "@sohedra/primitives-core/foundation/press";

/**
 * Lynx's press-and-hold listeners. A touch keeps the element it began on wherever the finger goes, so
 * that element hears the release: `usePressAndHold` reports it with `released`. A phone opens no menu
 * on a long press.
 */
export function pressAndHoldListeners<E>(): PressAndHoldListeners<E> & {
	/** The finger went up: tells the press-and-hold, if it listens. */
	readonly released: (input: E) => void;
} {
	let listener: ((input: E) => void) | null = null;
	return {
		listenForRelease(release) {
			listener = release;
			return () => (listener = null);
		},
		blockContextMenu: () => () => {},
		released(input) {
			const release = listener;
			listener = null;
			release?.(input);
		},
	};
}
