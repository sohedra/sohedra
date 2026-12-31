import type { InputRenderable, KeyEvent } from "@opentui/core";
import { type FilterKeyAction, isTypingKey } from "@sohedra/primitives-core/foundation/filter";
import {
	createChangeEventDetails,
	type Platform,
	REASONS,
} from "@sohedra/primitives-core/foundation/kernel";
import type { SelectFilterMode, SelectStore } from "@sohedra/primitives-core/select";

import type { PressEvent } from "../../foundation/button/index.js";
import { keyFactsOf, type OpenTUITypes } from "../../foundation/kernel/index.js";
import { listTriggerKeyDown, pressItem } from "../../foundation/list/index.js";
import { SelectRootContext } from "./select-context.js";

/**
 * The select a filter part sits in and its filter; it throws outside a select wrapped in
 * Select.FilterProvider.
 */
export function useSelectFilterPart(part: string): {
	select: SelectStore<OpenTUITypes>;
	filter: SelectFilterMode<OpenTUITypes>;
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
	select: SelectStore<OpenTUITypes>,
	action: FilterKeyAction,
	event: PressEvent,
): void {
	const input = select.filter?.inputElement;
	if (!input) return;
	if (action === "activate") {
		const item = select.collection.elementAt(select.activeIndex);
		if (item) {
			pressItem(item, event);
		}
	} else if (action === "close") {
		// Shift+Tab closes the popup and returns focus to the trigger, as in a plain select.
		const { popup, triggerElement } = select;
		const details = createChangeEventDetails<typeof REASONS.focusOut, {}, OpenTUITypes>(
			REASONS.focusOut,
			undefined,
		);
		popup.setOpen(false, details);
		if (triggerElement && !details.isCanceled) {
			triggerElement.focus();
		}
	} else if (action === "edit" || action === "navigate") {
		// Boundary: these come of a key. One that types only tells the list that the keys lead.
		listTriggerKeyDown(select, input, event as KeyEvent);
	}
}

/**
 * A key on the trigger of an open filterable select, whose input has the keyboard: an arrow moves through the
 * list, a letter is typed in the input, and focus goes there. Returns whether it was such a key.
 */
export function filterTriggerKeyDown(select: SelectStore<OpenTUITypes>, event: KeyEvent): boolean {
	const { filter } = select;
	const input = filter?.inputElement;
	if (!input || !select.popup.open) return false;
	const facts = keyFactsOf(event);
	const isArrow = facts.key === "ArrowUp" || facts.key === "ArrowDown";
	if (!isArrow && !isTypingKey(facts)) return false;
	input.focus();
	if (isArrow) {
		selectFilterAction(select, "navigate", event);
		return true;
	}
	// Boundary: the element is an `<input>`. OpenTUI gives the key to the trigger alone, which had focus.
	const field = input.renderable as InputRenderable;
	// A disabled one took no focus, and takes no text.
	if (field.focused) {
		filter.modality.keyDown();
		field.handleKeyPress(event);
	}
	return true;
}

/** The mouse moved over a filterable select's popup: the input gets focus back, but not from a part in the popup. */
export function filterPopupMouseMove(
	select: SelectStore<OpenTUITypes>,
	{ focus, tree }: Pick<Platform<OpenTUITypes>, "focus" | "tree">,
): void {
	const { popup } = select;
	const isInside = tree.contains(popup.popupElement, focus.record.element);
	const isInNested = (popup.tree?.children(popup.nodeId).length ?? 0) > 0;
	if (popup.open && !isInside && !isInNested) {
		select.filter?.inputElement?.focus();
	}
}
