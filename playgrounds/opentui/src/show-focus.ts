import { RenderableEvents } from "@opentui/core";
import type { BoxRenderable } from "@opentui/core";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

/** Colors a box without a border while it has the focus: `{@attach showFocus}`. */
export function showFocus(element: OpenTUIElement): () => void {
	// Boundary: a part may draw any element; the demos put this on boxes.
	const box = element.renderable as BoxRenderable;
	let before = box.backgroundColor;
	const show = (): void => {
		before = box.backgroundColor;
		box.backgroundColor = "#2563EB";
	};
	const hide = (): void => {
		box.backgroundColor = before;
	};
	box.on(RenderableEvents.FOCUSED, show);
	box.on(RenderableEvents.BLURRED, hide);
	return () => {
		box.off(RenderableEvents.FOCUSED, show);
		box.off(RenderableEvents.BLURRED, hide);
	};
}
