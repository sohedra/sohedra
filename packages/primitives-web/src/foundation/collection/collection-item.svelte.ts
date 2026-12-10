import type { CollectionItem } from "@sohedra/primitives-core/foundation/collection";
import type { Attachment } from "svelte/attachments";

import type { WebTypes } from "../kernel/index.js";
import { readItemInfo } from "./collection-item-info.js";

/**
 * Registers an item's element with its collection while it is attached: `label` is the text
 * typeahead matches, the element's text content when unset, read when typeahead needs it.
 */
export function attachCollectionItem<Metadata>(
	item: CollectionItem<WebTypes, Metadata>,
	label: () => string | undefined,
): Attachment<HTMLElement> {
	return (element) => {
		// The item stays registered while attached, again whenever its metadata changes.
		$effect(() => item.register(element, () => readItemInfo(element, label())));
	};
}
