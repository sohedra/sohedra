import type { KeyEvent } from "@opentui/core";
import type { SohedraEvent } from "@sohedra/primitives-core/foundation/kernel";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";
import { on } from "svelte/events";

import type { RovingFocusItem } from "./composite-types.js";

/**
 * Registers an item, and moves focus with the keys it leaves: what it is rendered as, such as a menu's
 * trigger or a number field, hears them first.
 */
export function attachRovingItem(item: RovingFocusItem) {
	return (element: OpenTUIElement): (() => void) => {
		const detach = item.attach(element);
		const onKeyDown = (key: SohedraEvent<KeyEvent>) => {
			if (!key.sohedraHandlerPrevented) {
				item.props.onKeyDown(key);
			}
		};
		// Boundary: Svelte's `on` names the DOM's types.
		const stop = on(element as never, "KeyDown", onKeyDown as never);
		return () => {
			stop();
			detach();
		};
	};
}
