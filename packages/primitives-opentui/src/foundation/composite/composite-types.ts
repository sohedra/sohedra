import type { KeyEvent } from "@opentui/core";
import type { CollectionItem } from "@sohedra/primitives-core/foundation/collection";
import type { CaretPosition, RovingFocus } from "@sohedra/primitives-core/foundation/composite";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

import type { ItemOwnFacts } from "../collection/index.js";
import type { OpenTUITypes } from "../kernel/index.js";

/** What `useRovingFocusItem` reads of an item: its tab stop and its place in it. */
export interface RovingFocusItemView<Metadata> {
	/** The roving tab stop the item belongs to. */
	readonly roving: RovingFocus<OpenTUITypes, Metadata>;
	/** The item's place in the tab stop's collection, which its store owns. */
	readonly entry: CollectionItem<OpenTUITypes, Metadata>;
}

/** What an item tells its roving tab stop, beyond what its box shows. */
export interface RovingFocusItemOptions extends ItemOwnFacts {
	/** The caret of a text field, which keeps the keys that move it until it is at an end. */
	readonly caret?: (() => CaretPosition | null) | undefined;
	/** Focus landed on the item, after it took the tab stop. */
	readonly onFocus?: (() => void) | undefined;
}

/** The props `useRovingFocusItem` puts on the item's box. */
export interface RovingFocusItemProps {
	/** Moves focus to the item an arrow, Home, End or Page key leads to. */
	readonly onKeyDown: (key: KeyEvent) => void;
}

/** What `useRovingFocusItem` returns. */
export interface RovingFocusItem {
	/** The item's props, for its box. */
	readonly props: RovingFocusItemProps;
	/** Registers the item's box and hears focus land on it. */
	readonly attach: (element: OpenTUIElement) => () => void;
}
