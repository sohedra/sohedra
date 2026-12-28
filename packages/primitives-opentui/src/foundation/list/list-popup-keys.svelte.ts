import type { KeyEvent, Renderable } from "@opentui/core";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";
import { on } from "svelte/events";

import { usePlatform } from "../kernel/index.js";

/**
 * Hands the popup's own `onKeyDown` each key that an item or a control in it had and didn't stop, as the web
 * does: OpenTUI gives a key to the focused element alone. `popup` returns `null` while it is closed.
 */
export function useListPopupKeys(popup: () => OpenTUIElement | null): void {
	const { focus } = usePlatform();
	$effect(() => {
		const element = popup();
		const focused = focus.record.element;
		if (!element || !focused || focused === element || !element.contains(focused)) return;
		function handOver(event: KeyEvent) {
			// Boundary: an open popup's element is a box, or what a `render` snippet put in its place.
			if (!event.propagationStopped) (element!.renderable as Renderable).onKeyDown?.(event);
		}
		// Boundary: Svelte's `on` names the DOM's types; the binding's elements take OpenTUI's events.
		return on(focused as never, "KeyDown", handOver as never);
	});
}
