import type { LynxMouseEvent } from "@sohedra/svelte-lynx";

import { isPhone, lynxPlatform, onMouseMove, type Props } from "../kernel/index.js";
import type { ListView } from "./list-types.js";

/** How long after the mouse left an item Lynx may still tell that it came to another, in ms. */
const ARRIVES_WITHIN = 30;

/** Drops the end of a list's highlight, once the mouse has left its item and may come to another. */
const leaves = new WeakMap<ListView["listNavigation"], () => void>();

/**
 * The mouse over an item of a popup list highlights it, and leaving it, other than to another item, clears
 * the highlight. Returns the item's props; `entry` is its place in the list, and `arrive` decides when the
 * item answers the mouse on it, at once when not given.
 */
export function useListItemMouse(
	list: ListView,
	entry: { readonly index: number },
	arrive: (answer: () => void) => void = (answer) => answer(),
): Props {
	if (isPhone()) return {};
	const { focus, scheduler } = lynxPlatform;

	function onmove(event: LynxMouseEvent) {
		const { listNavigation } = list;
		leaves.get(listNavigation)?.();
		// First: the mouse leads from now on, and so scrolls nothing.
		listNavigation.popupPointerMove();
		listNavigation.itemPointerMove(entry.index, event);
	}
	function onmouseleave(event: LynxMouseEvent) {
		const { listNavigation, collection, popup } = list;
		leaves.get(listNavigation)?.();
		const cancel = scheduler.timeout(() => {
			const left = listNavigation.itemPointerLeave({ touch: false, intoItem: false }, event);
			// Focus goes back to the popup only from an item: an input in the popup keeps it.
			const isOnItem = collection.elements.some((item) => focus.record.within(item));
			if (left && isOnItem && popup.popupElement) {
				focus.focus(popup.popupElement);
			}
		}, ARRIVES_WITHIN);
		leaves.set(listNavigation, cancel);
	}
	return { ...onMouseMove((event) => arrive(() => onmove(event))), onmouseleave };
}
