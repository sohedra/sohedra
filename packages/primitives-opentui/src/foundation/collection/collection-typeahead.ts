import type { KeyEvent } from "@opentui/core";
import type { KeyFacts } from "@sohedra/primitives-core/foundation/kernel";

import { keyFactsOf } from "../kernel/index.js";
import type { TypeaheadView } from "./collection-types.js";

/**
 * A key on the trigger or the popup of a list, for typing to jump to an item: hands it to the store.
 * Returns whether it typed something, which is all it does then.
 */
export function typeaheadKeyDown(store: TypeaheadView, event: KeyEvent): boolean {
	const input: KeyFacts = keyFactsOf(event);
	if (!store.typeaheadKeyDown(input, event)) return false;
	event.preventDefault();
	event.stopPropagation();
	return true;
}
