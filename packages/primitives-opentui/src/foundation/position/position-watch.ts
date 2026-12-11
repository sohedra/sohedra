// The terminal's watch for core's placement: the screen's and the boxes' resizes. OpenTUI refuses
// layout listeners below the root, so a box that moves without resizing is not followed.
import type { CliRenderer, Renderable } from "@opentui/core";
import type { OpenTUIElement } from "@sohedra/opentui/elements";

/**
 * Calls `update` now and whenever the popup's placement may have changed, until the returned
 * stop. The popup is laid out after it mounts, so its own resize always places it again; without
 * `tracking`, the anchor's doesn't.
 */
export function watchPosition(
	renderer: CliRenderer,
	anchor: OpenTUIElement,
	floating: OpenTUIElement,
	update: () => void,
	tracking: boolean,
): () => void {
	// Boundary: the anchor and the popup are boxes, attached by the time they are watched.
	const boxes = [floating, ...(tracking ? [anchor] : [])].map(
		(element) => element.renderable as Renderable | null,
	);
	renderer.on("resize", update);
	for (const box of boxes) box?.on("resize", update);
	update();
	return () => {
		renderer.off("resize", update);
		for (const box of boxes) box?.off("resize", update);
	};
}
