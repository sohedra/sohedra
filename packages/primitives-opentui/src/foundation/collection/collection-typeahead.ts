import type { KeyEvent } from "@opentui/core";

import { keyFactsOf } from "../kernel/index.js";
import type { TypeaheadView } from "./collection-types.js";

/**
 * A key on the trigger or the popup of a list, for typing to jump to an item: hands it to the store.
 */
export function typeaheadKeyDown(store: TypeaheadView, event: KeyEvent): void {
	if (!store.typeaheadKeyDown(keyFactsOf(event), event)) return;
	event.preventDefault();
	event.stopPropagation();
}
