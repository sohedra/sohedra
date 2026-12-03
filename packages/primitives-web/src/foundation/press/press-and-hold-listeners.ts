import type { PressAndHoldListeners } from "@sohedra/primitives-core/foundation/press";

import { ownerWindow } from "../kernel/index.js";

/**
 * The web's press-and-hold listeners: the release is the `pointerup` of the window that owns
 * `getElement()` (anywhere, so a release off the button counts; in the capture phase, so an
 * ancestor that stops it can't hide it), and a hold blocks that window's context menu (a touch
 * slightly off the button would open it). `wrap` turns the release into the gesture's input.
 */
export function pressAndHoldListeners<E>(
	getElement: () => Element | null,
	wrap: (event: PointerEvent) => E,
): PressAndHoldListeners<E> {
	return {
		listenForRelease(release) {
			const win = ownerWindow(getElement());
			const listener = (event: PointerEvent) => release(wrap(event));
			// Native: `on` would add a pointer listener a microtask late, after a quick release.
			win.addEventListener("pointerup", listener, { once: true, capture: true });
			return () => win.removeEventListener("pointerup", listener, { capture: true });
		},
		blockContextMenu() {
			const win = ownerWindow(getElement());
			const listener = (event: Event) => event.preventDefault();
			win.addEventListener("contextmenu", listener);
			return () => win.removeEventListener("contextmenu", listener);
		},
	};
}
