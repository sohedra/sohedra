// Lynx's watch for core's placement: what Lynx pushed about the anchor, the popup's content, the
// arrow and the page. A reaction that reads it runs again when any of them changes.
import type { LynxNode } from "@sohedra/lynx/elements";

import { layout, page } from "../kernel/index.js";

/**
 * What a placement depends on, read where it tracks: a new value places the popup again. `null`
 * until Lynx has reported the content's box, before which there is nothing to place.
 */
export function positionFacts(
	anchor: LynxNode,
	content: LynxNode,
	arrow: LynxNode | null,
): string | null {
	const contentBox = layout.get(content);
	if (!contentBox) return null;
	const box = (node: LynxNode | null) => {
		const rect = node ? layout.get(node) : undefined;
		return rect ? `${rect.x},${rect.y},${rect.width}x${rect.height}` : "";
	};
	// The content's size only: moving the popup reports its content again at a new place.
	const size = `${contentBox.width}x${contentBox.height}`;
	return [box(anchor), size, box(arrow), page.scrolls, page.width, page.height].join("|");
}
