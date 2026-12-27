import type { PressAndHoldListeners } from "@sohedra/primitives-core/foundation/press";

/**
 * The terminal's press-and-hold listeners. A held button has the mouse wherever it goes, so it hears
 * the release itself: `usePressAndHold` reports it with `released`. A terminal opens no menu.
 */
export function pressAndHoldListeners<E>(): PressAndHoldListeners<E> & {
	/** The mouse button went up: tells the press-and-hold, if it listens. */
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
