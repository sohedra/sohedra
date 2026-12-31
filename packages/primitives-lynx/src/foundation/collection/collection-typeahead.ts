import type { LynxKeyEvent } from "@sohedra/svelte-lynx";

import { keyFactsOf, takeKey } from "../kernel/index.js";
import type { TypeaheadView } from "./collection-types.js";

/**
 * A key on the trigger or the popup of a list, for typing to jump to an item: hands it to the store.
 * Returns whether it typed something, and so does nothing else.
 */
export function typeaheadKeyDown(store: TypeaheadView, event: LynxKeyEvent): boolean {
	const isTyped = store.typeaheadKeyDown(keyFactsOf(event), event);
	if (isTyped) {
		takeKey(event);
	}
	return isTyped;
}
