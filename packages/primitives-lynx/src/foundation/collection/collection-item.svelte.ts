import type { CollectionItem } from "@sohedra/primitives-core/foundation/collection";
import type { LynxElement } from "@sohedra/svelte-lynx";
import { on } from "svelte/events";

import { itemLaidOut, type LynxTypes } from "../kernel/index.js";
import { readItemInfo } from "./collection-item-info.js";
import type { ItemOwnFacts } from "./collection-types.js";

/** Registers an item's element with its collection while it is attached. */
export function attachCollectionItem<Metadata>(
	item: CollectionItem<LynxTypes, Metadata>,
	own: () => ItemOwnFacts,
): (element: LynxElement) => void {
	return (element) => {
		// The item stays registered while attached, again whenever its facts change.
		$effect(() => item.register(element, () => readItemInfo(own())));
		// While attached, its layouts tell its collection that the items may have moved.
		$effect(() => on(element, "layoutchange", itemLaidOut));
	};
}
