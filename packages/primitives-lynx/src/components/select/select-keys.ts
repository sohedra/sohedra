import type { SelectStore } from "@sohedra/primitives-core/select";
import type { LynxKeyEvent } from "@sohedra/svelte-lynx";

import { typeaheadKeyDown } from "../../foundation/collection/index.js";
import { isKeyTaken, type LynxTypes } from "../../foundation/kernel/index.js";
import { listPopupKeyDown } from "../../foundation/list/index.js";

/**
 * What a key in the select's popup does, also one that comes up from an item: typing jumps to an item,
 * others move. One that a control in the popup used does nothing.
 */
export function selectKeyDown(select: SelectStore<LynxTypes>): (event: LynxKeyEvent) => void {
	return (event) => {
		if (isKeyTaken(event)) return;
		// A Space presses what has focus, or nothing, but in a name being typed.
		if (event.key !== " " || select.typing) typeaheadKeyDown(select, event);
		// Also for a key that typed: the list learns that the keys lead, and scrolls to what they find.
		listPopupKeyDown(select, event);
	};
}
