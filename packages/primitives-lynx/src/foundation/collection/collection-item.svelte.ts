import type { LynxNode } from "@sohedra/lynx/elements";
import type { CollectionItem } from "@sohedra/primitives-core/foundation/collection";

import type { LynxTypes } from "../kernel/index.js";
import { readItemInfo } from "./collection-item-info.js";
import type { ItemOwnFacts } from "./collection-types.js";

/** Registers an item's element with its collection while it is attached. */
export function attachCollectionItem<Metadata>(
	item: CollectionItem<LynxTypes, Metadata>,
	own: () => ItemOwnFacts,
): (element: LynxNode) => void {
	return (element) => {
		// The item stays registered while attached, again whenever its facts change.
		$effect(() => item.register(element, () => readItemInfo(own())));
	};
}
