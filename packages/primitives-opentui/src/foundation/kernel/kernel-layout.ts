import type { CliRenderer, Renderable, ScrollBoxRenderable } from "@opentui/core";
import { Emitter } from "@sohedra/primitives-core/foundation/kernel";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

const layouts = new WeakMap<CliRenderer, Emitter<{ changed: undefined }>>();

/**
 * Calls `listener` after each new layout of `renderer`'s app, until the returned stop. OpenTUI has one
 * listener for them all: Node.js warns of a leak at the eleventh.
 */
export function onLayoutChange(renderer: CliRenderer, listener: () => void): () => void {
	let layout = layouts.get(renderer);
	if (!layout) {
		const made = new Emitter<{ changed: undefined }>();
		renderer.root.on("layout-changed", () => made.emit("changed", undefined));
		layouts.set(renderer, made);
		layout = made;
	}
	return layout.on("changed", listener);
}

/** Scrolls every scrollbox around `box`, as a browser does, or those up to `last`, until the box shows. */
export function showInScrollBoxes(box: Renderable, last: Renderable | null = null): void {
	for (let at = box.parent; at; at = at === last ? null : at.parent) {
		if ("scrollChildIntoView" in at) {
			(at as ScrollBoxRenderable).scrollChildIntoView(box, { align: "nearest" });
		}
	}
}

/** Scrolls what is around `element`, or around it in `container`, until the element shows. */
export function scrollIntoView(element: OpenTUIElement, container?: OpenTUIElement): void {
	// Boundary: an element of the app has its renderable until it is gone.
	const box = element.renderable as Renderable | null;
	if (box) {
		showInScrollBoxes(box, container?.renderable as Renderable | undefined);
	}
}
