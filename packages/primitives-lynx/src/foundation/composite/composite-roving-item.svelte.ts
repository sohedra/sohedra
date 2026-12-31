import type { SohedraEvent } from "@sohedra/primitives-core/foundation/kernel";
import type { LynxEvent, LynxKeyEvent } from "@sohedra/svelte-lynx";
import { on } from "svelte/events";

import { attachCollectionItem } from "../collection/index.js";
import { attachTabStop } from "../focus/index.js";
import { isKeyTaken, isPhone, lynxPlatform, takeKey, useFocusRecord } from "../kernel/index.js";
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

	function onkeydown(event: SohedraEvent<LynxKeyEvent>) {
		const move = readMove(event);
		if (!move || event.sohedraHandlerPrevented) return;
		const { caret } = options();
		// A text field takes every key along its text: whether its caret needs this one is asked here.
		const isAlongText = caret && (move.move === "left" || move.move === "right");
		if (isKeyTaken(event) && !isAlongText) return;
		const index = roving.move(move, { textInput: caret?.() ?? null });
		if (index === null) return;
		takeKey(event);
		const next = roving.collection.elementAt(index);
		if (next) {
			lynxPlatform.focus.focus(next);
		}
	}

	function onfocus(event: LynxEvent) {
		record.props.onfocus(event);
		roving.highlight(entry.index);
		options().onFocus?.(event);
	}

	const register = attachCollectionItem(entry, options);
	return {
		// A phone sends the page no key and focuses no view.
		props: isPhone() ? {} : { onfocus, onblur: record.props.onblur },
		attach(element) {
			register(element);
			// After the element's own handlers: a part the item is rendered as, such as a menu's trigger, has
			// the key first.
			$effect(() => (isPhone() ? undefined : on(element, "keydown", onkeydown)));
			return attachTabStop(element, () => roving.tabIndex(entry.index) === 0);
		},
	};
}
