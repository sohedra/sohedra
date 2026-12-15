import type { LynxCommonEvent, LynxKeyEvent } from "@sohedra/lynx/elements";

import { attachCollectionItem } from "../collection/index.js";
import { lynxPlatform, useFocusRecord } from "../kernel/index.js";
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
		const index = move && roving.move(move, { textInput: null });
		if (index == null) return;
		const next = roving.collection.elementAt(index);
		if (next) lynxPlatform.focus.focus(next);
	}

	function onfocus(event: LynxCommonEvent) {
		record.props.onfocus(event);
		roving.highlight(entry.index);
		options().onFocus?.();
	}

	return {
		props: { onkeydown, onfocus, onblur: record.props.onblur },
		attach: attachCollectionItem(entry, options),
	};
}
