import type { KeyEvent, Renderable } from "@opentui/core";
import type { CaretPosition, RovingFocus } from "@sohedra/primitives-core/foundation/composite";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

import { attachCollectionItem } from "../collection/index.js";
import { type OpenTUITypes, skipInTabOrder } from "../kernel/index.js";
import { readMove } from "../move/index.js";
import type {
	RovingFocusItem,
	RovingFocusItemOptions,
	RovingFocusItemView,
} from "./composite-types.js";

/** Moves focus from the highlighted item to the one `key` leads to. Returns whether it did. */
export function moveRovingFocus<Metadata>(
	roving: RovingFocus<OpenTUITypes, Metadata>,
	key: KeyEvent,
	caret: CaretPosition | null = null,
): boolean {
	const move = readMove(key);
	const index = move && roving.move(move, { textInput: caret });
	if (index == null) return false;
	key.preventDefault();
	key.stopPropagation();
	roving.collection.elementAt(index)?.focus();
	return true;
}

/**
 * An item of a roving tab stop: its box registers with the tab stop's collection, takes the tab
 * stop when focus lands on it, and moves focus on the keys that make a move, since keys reach
 * only the focused box.
 */
export function useRovingFocusItem<Metadata>(
	item: RovingFocusItemView<Metadata>,
	options: () => RovingFocusItemOptions,
): RovingFocusItem {
	const { roving, entry } = item;
	const register = attachCollectionItem(entry, options);

	const onKeyDown = (key: KeyEvent) =>
		void moveRovingFocus(roving, key, options().caret?.() ?? null);

	function attach(element: OpenTUIElement) {
		register(element);
		// Boundary: an attached box has its renderable.
		const renderable = element.renderable as Renderable;
		const onFocused = () => {
			roving.highlight(entry.index);
			options().onFocus?.();
		};
		renderable.on("focused", onFocused);
		// The group is one stop for Tab: its highlighted item.
		const keepInOrder = skipInTabOrder(renderable, () => roving.tabIndex(entry.index) !== 0);
		return () => {
			renderable.off("focused", onFocused);
			keepInOrder();
		};
	}

	return { props: { onKeyDown }, attach };
}
