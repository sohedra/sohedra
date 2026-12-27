import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

import type { PressEvent } from "../button/index.js";
import type { Props } from "../kernel/index.js";
import type { ItemPress, ItemPressOptions } from "./list-types.js";

const presses = new WeakMap<OpenTUIElement, (event: PressEvent) => void>();

/**
 * Lets a key press an item that hasn't focus, as Enter in a combobox's input does: `pressItem` then
 * calls the item's press handlers, the user's too.
 */
export function useItemPress(options: () => ItemPressOptions): ItemPress {
	let onPress: ((event: PressEvent) => void) | undefined;
	return {
		attach(element) {
			presses.set(element, (event) => {
				if (!options().disabled) onPress?.(event);
			});
			return () => void presses.delete(element);
		},
		after(merged: Props): Props {
			// Boundary: the merged props are the item's, with its press.
			onPress = merged.onPress as typeof onPress;
			return merged;
		},
	};
}

/** Presses the item `element` for the key `event`. */
export function pressItem(element: OpenTUIElement, event: PressEvent): void {
	presses.get(element)?.(event);
}
