import { isTypingKey } from "@sohedra/primitives-core/foundation/filter";
import type { LynxKeyEvent } from "@sohedra/svelte-lynx";

import { keyFactsOf, lynxPlatform, takeKey } from "../kernel/index.js";
import { typeInFilter } from "./filter-input.js";
import type { FilterPopupView } from "./filter-types.js";

/**
 * A key on the trigger of an open list that filters, whose input has the keyboard: an arrow moves through the
 * list, a letter is typed in the input, and focus goes there. Returns whether it was such a key.
 */
export function filterTriggerKeyDown(list: FilterPopupView, event: LynxKeyEvent): boolean {
	const input = list.filter?.inputElement;
	if (!input || !list.popup.open) return false;
	const facts = keyFactsOf(event);
	const isArrow = facts.key === "ArrowUp" || facts.key === "ArrowDown";
	if (!isArrow && !isTypingKey(facts)) return false;
	takeKey(event);
	lynxPlatform.focus.focus(input);
	if (isArrow) {
		list.onArrow(event);
	} else {
		// The focus comes too late for a letter to reach the input by itself.
		typeInFilter(input, facts.key, event);
	}
	return true;
}

/** The mouse moved over the popup of a list that filters: its input gets focus back, but not from a part in the popup. */
export function filterPopupMouseMove({ filter, popup }: Omit<FilterPopupView, "onArrow">): void {
	const { focus, tree } = lynxPlatform;
	const isInside = tree.contains(popup.popupElement, focus.record.element);
	const isInNested = (popup.tree?.children(popup.nodeId).length ?? 0) > 0;
	if (popup.open && !isInside && !isInNested && filter?.inputElement) {
		focus.focus(filter.inputElement);
	}
}
