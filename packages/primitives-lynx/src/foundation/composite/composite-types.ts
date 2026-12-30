import type { CollectionItem } from "@sohedra/primitives-core/foundation/collection";
import type { CaretPosition, RovingFocus } from "@sohedra/primitives-core/foundation/composite";
import type { LynxEvent, LynxKeyEvent, LynxElement } from "@sohedra/svelte-lynx";

import type { ItemOwnFacts } from "../collection/index.js";
import type { LynxTypes } from "../kernel/index.js";

/** What `useRovingFocusItem` reads of an item: its tab stop and its place in it. */
export interface RovingFocusItemView<Metadata> {
	/** The roving tab stop the item belongs to. */
	readonly roving: RovingFocus<LynxTypes, Metadata>;
	/** The item's place in the tab stop's collection, which its store owns. */
	readonly entry: CollectionItem<LynxTypes, Metadata>;
}

/** What an item tells its roving tab stop, beyond what its element shows. */
export interface RovingFocusItemOptions extends ItemOwnFacts {
	/** The caret of a text field, which keeps the keys that move it until it is at an end. */
	readonly caret?: (() => CaretPosition | null) | undefined;
	/** Focus landed on the item, after it took the tab stop. */
	readonly onFocus?: (() => void) | undefined;
}

/** The props `useRovingFocusItem` puts on the item's element: none on a phone. */
export interface RovingFocusItemProps {
	/** Moves focus to the item an arrow, Home, End or Page key leads to. */
	readonly onkeydown?: (event: LynxKeyEvent) => void;
	/** Records the focus and takes the tab stop. */
	readonly onfocus?: (event: LynxEvent) => void;
	/** Records that focus left the item. */
	readonly onblur?: () => void;
}

/** What `useRovingFocusItem` returns. */
export interface RovingFocusItem {
	/** The item's props, for its element. */
	readonly props: RovingFocusItemProps;
	/** Registers the item's element with the tab stop's collection. */
	readonly attach: (element: LynxElement) => () => void;
}
