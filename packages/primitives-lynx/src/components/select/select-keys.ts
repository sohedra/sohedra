import type { SelectStore } from "@sohedra/primitives-core/select";
import type { LynxKeyEvent } from "@sohedra/svelte-lynx";

import { typeaheadKeyDown } from "../../foundation/collection/index.js";
import { requestClose } from "../../foundation/dismiss/index.js";
import type { LynxTypes } from "../../foundation/kernel/index.js";
import { listPopupKeyDown } from "../../foundation/list/index.js";

/** Escape closes the select on a desktop, whose overlay asks for no close. */
export function closeOnEscape(event: LynxKeyEvent): void {
	if (event.key === "Escape") {
		requestClose(event);
	}
}

/**
 * What a key in the select's popup does, also one that comes up from an item: Escape closes, typing
 * jumps to an item, others move.
 */
export function selectKeyDown(select: SelectStore<LynxTypes>): (event: LynxKeyEvent) => void {
	return (event) => {
		closeOnEscape(event);
		// A Space presses what has focus, or nothing, but in a name being typed.
		if (event.key !== " " || select.typing) typeaheadKeyDown(select, event);
		// Also for a key that typed: the list learns that the keys lead, and scrolls to what they find.
		listPopupKeyDown(select, event);
	};
}
