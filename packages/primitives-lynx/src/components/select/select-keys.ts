import type { SelectStore } from "@sohedra/primitives-core/select";
import type { LynxKeyEvent } from "@sohedra/svelte-lynx";

import { typeaheadKeyDown } from "../../foundation/collection/index.js";
import type { LynxTypes } from "../../foundation/kernel/index.js";
import { listPopupKeyDown } from "../../foundation/list/index.js";

/** What a key on the select's popup or on one of its items does: typing jumps to an item, others move. */
export function selectKeyDown(select: SelectStore<LynxTypes>): (event: LynxKeyEvent) => void {
	return (event) => {
		typeaheadKeyDown(select, event);
		// Also for a key that typed: the list learns that the keys lead, and scrolls to what they find.
		listPopupKeyDown(select, event);
	};
}
