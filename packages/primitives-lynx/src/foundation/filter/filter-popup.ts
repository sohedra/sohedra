import { isTypingKey } from "@sohedra/primitives-core/foundation/filter";
import type { LynxKeyEvent } from "@sohedra/svelte-lynx";

import { isKeyTaken, keyFactsOf, lynxPlatform, takeKey } from "../kernel/index.js";
import { pressInFilter } from "./filter-input.js";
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
	pressInFilter(input, event);
	return true;
}

/** Whether an open list that filters has `event` for its input: one that types, moves or closes. */
function isFilterKey(event: LynxKeyEvent): boolean {
	const { key } = event;
	if (key === "Tab") return event.shiftKey;
	return (
		key.startsWith("Arrow") || key === "Home" || key === "End" || isTypingKey(keyFactsOf(event))
	);
}

/**
 * A key on another control in the popup of a list that filters, which that left: focus goes back to the input,
 * and the key does there what it does on it.
 */
export function filterPopupKeyDown({ filter, popup }: FilterPopupView, event: LynxKeyEvent): void {
	const { focus, tree } = lynxPlatform;
	const input = filter?.inputElement;
	const focused = focus.record.element;
	if (!input || !popup.open || isKeyTaken(event) || !isFilterKey(event)) return;
	// An app's own `<input>` tells nobody of its focus, and has its keys to itself.
	if (focused === input || !tree.contains(popup.popupElement, focused)) return;
	takeKey(event);
	focus.focus(input);
	pressInFilter(input, event);
}

/** The mouse moved over the popup of a list that filters: its input gets focus back, but not from a part in the popup. */
export function filterPopupMouseMove({ filter, popup }: FilterPopupView): void {
	const { focus, tree } = lynxPlatform;
	const isInside = tree.contains(popup.popupElement, focus.record.element);
	const isInNested = (popup.tree?.children(popup.nodeId).length ?? 0) > 0;
	if (popup.open && !isInside && !isInNested && filter?.inputElement) {
		focus.focus(filter.inputElement);
	}
}
