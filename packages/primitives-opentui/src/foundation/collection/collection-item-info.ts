import type { Renderable, TextNodeRenderable, TextRenderable } from "@opentui/core";
import type { ItemFacts } from "@sohedra/primitives-core/foundation/collection";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

import type { ItemOwnFacts } from "./collection-types.js";

/** Not by `toChunks()`, which takes the text for drawn. */
function textOfNode({ children }: TextNodeRenderable): string {
	return children.map((child) => (typeof child === "string" ? child : textOfNode(child))).join("");
}

/** The text `renderable` shows. */
export function textOf(renderable: Renderable): string {
	// Boundary: only OpenTUI's texts have a `plainText`, which has what their nodes say a frame later.
	const { plainText, textNode } = renderable as Partial<
		Pick<TextRenderable, "plainText" | "textNode">
	>;
	if (textNode && textNode.children.length > 0) return textOfNode(textNode);
	return (
		plainText ??
		renderable
			.getChildren()
			.map((child) => textOf(child as Renderable))
			.join("")
	);
}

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
		label: own.label ?? (renderable ? textOf(renderable) : undefined),
		active: own.active,
	};
}
