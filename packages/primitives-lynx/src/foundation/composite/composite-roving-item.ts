import type { LynxEvent, LynxKeyEvent } from "@sohedra/svelte-lynx";

import { attachCollectionItem } from "../collection/index.js";
import { attachTabStop } from "../focus/index.js";
import { isPhone, lynxPlatform, takeKey, useFocusRecord } from "../kernel/index.js";
import { readMove } from "../move/index.js";
import type {
	RovingFocusItem,
	RovingFocusItemOptions,
	RovingFocusItemView,
} from "./composite-types.js";

/**
 * An item of a roving tab stop: its element registers with the tab stop's collection, takes the
 * tab stop when focus lands on it, and moves focus on the keys that make a move, which reach the
 * focused element only.
 */
export function useRovingFocusItem<Metadata>(
	item: RovingFocusItemView<Metadata>,
	options: () => RovingFocusItemOptions,
): RovingFocusItem {
	const { roving, entry } = item;
	const record = useFocusRecord();

	function onkeydown(event: LynxKeyEvent) {
		const move = readMove(event);
		const index = move && roving.move(move, { textInput: options().caret?.() ?? null });
		if (index == null) return;
		takeKey(event);
		const next = roving.collection.elementAt(index);
		if (next) lynxPlatform.focus.focus(next);
	}

	function onfocus(event: LynxEvent) {
		record.props.onfocus(event);
		roving.highlight(entry.index);
		options().onFocus?.();
	}

	const register = attachCollectionItem(entry, options);
	return {
		// A phone sends the page no key and focuses no view.
		props: isPhone() ? {} : { onkeydown, onfocus, onblur: record.props.onblur },
		attach(element) {
			register(element);
			return attachTabStop(element, () => roving.tabIndex(entry.index) === 0);
		},
	};
}
