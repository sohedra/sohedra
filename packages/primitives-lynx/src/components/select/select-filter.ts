import type { FilterKeyAction } from "@sohedra/primitives-core/foundation/filter";
import { createChangeEventDetails, REASONS } from "@sohedra/primitives-core/foundation/kernel";
import type { SelectFilterMode, SelectStore } from "@sohedra/primitives-core/select";
import type { LynxEvent, LynxKeyEvent } from "@sohedra/svelte-lynx";

import type { PressEvent } from "../../foundation/button/index.js";
import { lynxPlatform, type LynxTypes } from "../../foundation/kernel/index.js";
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
		if (item) {
			pressItem(item, event as PressEvent);
		}
	} else if (action === "close") {
		// Shift+Tab closes the popup and returns focus to the trigger, as in a plain select.
		const { popup, triggerElement } = select;
		const details = createChangeEventDetails<typeof REASONS.focusOut, {}, LynxTypes>(
			REASONS.focusOut,
			undefined,
		);
		popup.setOpen(false, details);
		if (triggerElement && !details.isCanceled) {
			lynxPlatform.focus.focus(triggerElement);
		}
	} else if (action === "edit" || action === "navigate") {
		// Boundary: these come of a key. One that types only tells the list that the keys lead.
		listTriggerKeyDown(select, input, event as LynxKeyEvent);
	}
}
