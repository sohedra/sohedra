import type { ItemFacts } from "@sohedra/primitives-core/foundation/collection";

import type { ItemOwnFacts } from "./collection-types.js";

/**
 * What Lynx knows about an item: what its part says. Lynx answers visibility only asynchronously,
 * so an item counts as shown, and a view can't be disabled natively.
 */
export function readItemInfo(own: ItemOwnFacts): ItemFacts {
	return {
		hidden: false,
		disabled: own.disabled,
		nativelyDisabled: own.unfocusable ?? false,
		label: own.label,
		active: own.active,
	};
}
