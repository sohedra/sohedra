import type { ItemFacts } from "@sohedra/primitives-core/foundation/collection";

import { isElementVisible } from "../kernel/index.js";
import { ACTIVE_COMPOSITE_ITEM } from "./collection-markers.js";

/**
 * What the web knows about an item: hidden (not rendered visibly), hidden itself (its `hidden`
 * attribute), disabled (the `disabled` attribute or `aria-disabled="true"`), natively disabled
 * (`:disabled`), its label (the given one, else its text content), and whether it is marked as its
 * component's active item.
 */
export function readItemInfo(element: Element, label: string | undefined): ItemFacts {
	return {
		hidden: !isElementVisible(element),
		hiddenItself: element.hasAttribute("hidden"),
		disabled: element.hasAttribute("disabled") || element.getAttribute("aria-disabled") === "true",
		nativelyDisabled: element.matches(":disabled"),
		label: label ?? element.textContent ?? undefined,
		active: element.hasAttribute(ACTIVE_COMPOSITE_ITEM),
	};
}
