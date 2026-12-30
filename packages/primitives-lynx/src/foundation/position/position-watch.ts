// Lynx's watch for core's placement: what Lynx pushed about the anchor, the popup, the arrow and the
// page. A reaction that reads it runs again when any of them changes.
import { keyboard, type LynxElement } from "@sohedra/svelte-lynx";

import { layout, page } from "../kernel/index.js";

/**
 * What a placement depends on, read where it tracks: a new value places the popup again. `null`
 * until Lynx has reported the popup's box, before which there is nothing to place. Without an
 * `anchor`, the anchor's layout shifts are not followed.
 */
export function positionFacts(
	anchor: LynxElement | null,
	popup: LynxElement,
	arrow: LynxElement | null,
): string | null {
	const popupBox = layout.get(popup);
	if (!popupBox) return null;
	const box = (node: LynxElement | null) => {
		const rect = node ? layout.get(node) : undefined;
		return rect ? `${rect.x},${rect.y},${rect.width}x${rect.height}` : "";
	};
	// The popup's size only: moving the popup reports it again at a new place.
	const size = `${popupBox.width}x${popupBox.height}`;
	const { width, height, scrolls } = page;
	return [box(anchor), size, box(arrow), scrolls, width, height, keyboard.current.height].join("|");
}
