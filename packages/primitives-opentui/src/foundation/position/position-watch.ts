import type { CliRenderer, Renderable, ScrollBoxRenderable } from "@opentui/core";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

import type { PositionerAnchor } from "./position-types.js";

/** Calls `update` whenever `box` may have moved or got another size, until the returned stop. */
function followBox(renderer: CliRenderer, box: Renderable, update: () => void): () => void {
	const { root } = renderer;
	const bars: ScrollBoxRenderable["verticalScrollBar"][] = [];
	for (let at = box.parent; at; at = at.parent) {
		if ("verticalScrollBar" in at) {
			const { horizontalScrollBar, verticalScrollBar } = at as ScrollBoxRenderable;
			bars.push(horizontalScrollBar, verticalScrollBar);
		}
	}
	// OpenTUI refuses layout listeners below the root. Scrolling lays nothing out.
	root.on("layout-changed", update);
	for (const bar of bars) {
		bar.on("change", update);
	}
	return () => {
		root.off("layout-changed", update);
		for (const bar of bars) {
			bar.off("change", update);
		}
	};
}

/**
 * Calls `update` now and whenever the popup's placement may have changed, until the returned
 * stop. The popup and its arrow are laid out after they mount, so their own resizes always place
 * it again; without `tracking`, what the anchor does doesn't.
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
	const boxes = [floating, arrow].map(
		(element) => element?.renderable as Renderable | null | undefined,
	);
	const anchorBox = tracking && "renderable" in anchor && (anchor.renderable as Renderable | null);
	const stopFollowing = anchorBox ? followBox(renderer, anchorBox, update) : null;
	renderer.on("resize", update);
	for (const box of boxes) {
		box?.on("resize", update);
	}
	update();
	return () => {
		stopFollowing?.();
		renderer.off("resize", update);
		for (const box of boxes) {
			box?.off("resize", update);
		}
	};
}
