import type { Renderable } from "@opentui/core";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

const contents = new WeakSet<Renderable>();

/** Marks what Drawer.Content rendered: a press in it selects text, and drags nothing. */
export function markContent(element: OpenTUIElement): void {
	// Boundary: the part is a box, or what a `render` snippet put in its place.
	contents.add(element.renderable as Renderable);
}

/** Whether `box` is a Drawer.Content. */
export const isContent = (box: Renderable): boolean => contents.has(box);
