import { type FilterKeyAction, isTypingKey } from "@sohedra/primitives-core/foundation/filter";
import { createChangeEventDetails, REASONS } from "@sohedra/primitives-core/foundation/kernel";
import type { SelectFilterMode, SelectStore } from "@sohedra/primitives-core/select";
import type { LynxEvent, LynxKeyEvent } from "@sohedra/svelte-lynx";

import type { PressEvent } from "../../foundation/button/index.js";
import { typeInFilter } from "../../foundation/filter/index.js";
import {
	keyFactsOf,
	lynxPlatform,
	type LynxTypes,
	takeKey,
} from "../../foundation/kernel/index.js";
import { listTriggerKeyDown, pressItem } from "../../foundation/list/index.js";
import { SelectRootContext } from "./select-context.js";

/**
 * The select a filter part sits in and its filter; it throws outside a select wrapped in
 * Select.FilterProvider.
 */
export function useSelectFilterPart(part: string): {
	select: SelectStore<LynxTypes>;
	filter: SelectFilterMode<LynxTypes>;
} {
	const select = SelectRootContext.getOr(null);
	const filter = select?.filter ?? null;
	if (select === null || filter === null) {
		throw new Error(
			`Sohedra: <Select.${part}> must be placed in a select wrapped in <Select.FilterProvider>.`,
		);
	}
	return { select, filter };
}

/** Does what the key `event` on the input asks of the list, whose items never have focus. */
export function selectFilterAction(
	select: SelectStore<LynxTypes>,
	action: FilterKeyAction,
	event: PressEvent | LynxEvent,
): void {
	const input = select.filter?.inputElement;
	if (!input) return;
	if (action === "activate") {
		const item = select.collection.elementAt(select.activeIndex);
		// Boundary: the keyboard's confirm key presses as Enter does, with an event of its own.
		if (item) pressItem(item, event as PressEvent);
	} else if (action === "close") {
		// Shift+Tab closes the popup and returns focus to the trigger, as in a plain select.
		const { popup, triggerElement } = select;
		const details = createChangeEventDetails<typeof REASONS.focusOut, {}, LynxTypes>(
			REASONS.focusOut,
			undefined,
		);
		popup.setOpen(false, details);
		if (triggerElement && !details.isCanceled) lynxPlatform.focus.focus(triggerElement);
	} else if (action === "edit" || action === "navigate") {
		// Boundary: these come of a key. One that types only tells the list that the keys lead.
		listTriggerKeyDown(select, input, event as LynxKeyEvent);
	}
}

/**
 * A key on the trigger of an open filterable select, whose input has the keyboard: an arrow moves through the
 * list, a letter is typed in the input, and focus goes there. Returns whether it was such a key.
 */
export function filterTriggerKeyDown(select: SelectStore<LynxTypes>, event: LynxKeyEvent): boolean {
	const { filter } = select;
	const input = filter?.inputElement;
	if (!input || !select.popup.open) return false;
	const facts = keyFactsOf(event);
	const isArrow = facts.key === "ArrowUp" || facts.key === "ArrowDown";
	if (!isArrow && !isTypingKey(facts)) return false;
	takeKey(event);
	lynxPlatform.focus.focus(input);
	if (isArrow) {
		selectFilterAction(select, "navigate", event);
	} else {
		// The focus comes too late for a letter to reach the input by itself.
		typeInFilter(input, facts.key, event);
	}
	return true;
}

/** The mouse moved over a filterable select's popup: the input gets focus back, but not from a part in the popup. */
export function filterPopupMouseMove(select: SelectStore<LynxTypes>): void {
	const { filter, popup } = select;
	const { focus, tree } = lynxPlatform;
	const isInside = tree.contains(popup.popupElement, focus.record.element);
	const isInNested = (popup.tree?.children(popup.nodeId).length ?? 0) > 0;
	if (popup.open && !isInside && !isInNested && filter?.inputElement) {
		focus.focus(filter.inputElement);
	}
}
