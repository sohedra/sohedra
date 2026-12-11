import type { CollectionItem } from "@sohedra/primitives-core/foundation/collection";
import type { RovingFocus } from "@sohedra/primitives-core/foundation/composite";

import type { WebTypes } from "../kernel/index.js";

/** What `useRovingFocusItem` reads of an item: its tab stop and its place in it. */
export interface RovingFocusItemView<Metadata> {
	/** The roving tab stop the item belongs to. */
	readonly roving: RovingFocus<WebTypes, Metadata>;
	/** The item's place in the tab stop's collection, which its store owns. */
	readonly entry: CollectionItem<WebTypes, Metadata>;
}
