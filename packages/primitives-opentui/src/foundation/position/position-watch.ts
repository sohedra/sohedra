// The terminal's watch for core's placement: the screen's and the boxes' resizes. OpenTUI refuses
// layout listeners below the root, so a box that moves without resizing is not followed.
import type { CliRenderer, Renderable } from "@opentui/core";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

import type { PositionerAnchor } from "./position-types.js";

/**
 * Calls `update` now and whenever the popup's placement may have changed, until the returned
 * stop. The popup and its arrow are laid out after they mount, so their own resizes always place
 * it again; without `tracking`, the anchor's doesn't.
 */
export function watchPosition(
	renderer: CliRenderer,
	anchor: PositionerAnchor,
	floating: OpenTUIElement,
	arrow: OpenTUIElement | null,
	update: () => void,
	tracking: boolean,
): () => void {
	// Boundary: the anchor, the popup and the arrow are boxes, attached by the time they are watched.
	const boxes = [floating, arrow, tracking && "renderable" in anchor ? anchor : null].map(
		(element) => element?.renderable as Renderable | null | undefined,
	);
	renderer.on("resize", update);
	for (const box of boxes) box?.on("resize", update);
	update();
	return () => {
		renderer.off("resize", update);
		for (const box of boxes) box?.off("resize", update);
	};
}
