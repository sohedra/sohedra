import type { KeyEvent, Renderable } from "@opentui/core";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

import { attachCollectionItem } from "../collection/index.js";
import { readMove } from "../move/index.js";
import type {
	RovingFocusItem,
	RovingFocusItemOptions,
	RovingFocusItemView,
} from "./composite-types.js";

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

	function onKeyDown(key: KeyEvent) {
		const move = readMove(key);
		const index = move && roving.move(move, { textInput: null });
		if (index == null) return;
		key.preventDefault();
		roving.collection.elementAt(index)?.focus();
	}

	function attach(element: OpenTUIElement) {
		register(element);
		// Boundary: an attached box has its renderable.
		const renderable = element.renderable as Renderable;
		const onFocused = () => {
			roving.highlight(entry.index);
			options().onFocus?.();
		};
		renderable.on("focused", onFocused);
		return () => renderable.off("focused", onFocused);
	}

	return { props: { onKeyDown }, attach };
}
