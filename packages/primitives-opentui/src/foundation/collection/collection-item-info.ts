import type { Renderable } from "@opentui/core";
import type { ItemFacts } from "@sohedra/primitives-core/foundation/collection";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

import type { ItemOwnFacts } from "./collection-types.js";

/**
 * What the terminal knows about an item: hidden when its box isn't visible, and what its part
 * says. A box can't be disabled natively.
 */
export function readItemInfo(element: OpenTUIElement, own: ItemOwnFacts): ItemFacts {
	// Boundary: an item is a box, whose renderable says whether it is shown.
	const renderable = element.renderable as Renderable | null;
	return {
		hidden: renderable?.visible === false,
		disabled: own.disabled,
		nativelyDisabled: own.unfocusable ?? false,
		label: own.label,
		active: own.active,
	};
}
