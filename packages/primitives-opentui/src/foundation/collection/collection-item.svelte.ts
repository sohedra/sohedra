import type { CollectionItem } from "@sohedra/primitives-core/foundation/collection";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

import type { OpenTUITypes } from "../kernel/index.js";
import { readItemInfo } from "./collection-item-info.js";
import type { ItemOwnFacts } from "./collection-types.js";

/** Registers an item's box with its collection while it is attached. */
export function attachCollectionItem<Metadata>(
	item: CollectionItem<OpenTUITypes, Metadata>,
	own: () => ItemOwnFacts,
): (element: OpenTUIElement) => void {
	return (element) => {
		// The item stays registered while attached, again whenever its facts change.
		$effect(() => item.register(element, () => readItemInfo(element, own())));
	};
}
