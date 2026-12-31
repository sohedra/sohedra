import type { Renderable } from "@opentui/core";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

import { InItemContext, type PressEvent } from "../button/index.js";
import type { Props } from "../kernel/index.js";
import type { ItemPress, ItemPressOptions } from "./list-types.js";

const presses = new WeakMap<OpenTUIElement, (event: PressEvent) => void>();

/**
 * Lets a key press an item that hasn't focus, as Enter in a combobox's input or on a button in the item
 * does: it calls the item's press handlers, the user's too. Call it once while the item starts.
 */
export function useItemPress(options: () => ItemPressOptions): ItemPress {
	let onPress: ((event: PressEvent) => void) | undefined;
	let box: Renderable | null = null;
	function press(event: PressEvent) {
		if (!options().disabled) {
			onPress?.(event);
		}
	}
	InItemContext.set({
		get box() {
			return box;
		},
		press,
	});
	return {
		attach(element) {
			// Boundary: an item is a box, which has its renderable once attached.
			box = element.renderable as Renderable;
			presses.set(element, press);
			return () => {
				box = null;
				presses.delete(element);
			};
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
