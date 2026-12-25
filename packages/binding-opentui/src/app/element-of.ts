// From an OpenTUI object back to the element of the app it stands for.

import type { BaseRenderable } from "@opentui/core";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

import { ownerOf } from "../renderer/tree.ts";

/**
 * The element of the app an OpenTUI object stands for: the element that made it, or for the
 * anonymous `<text>` that shows an element's loose text, that element; for `renderer.root`, the
 * app's root. Null for an object no element of an app made.
 *
 * ```ts
 * renderer.on("focused_renderable", (renderable) => (focused = elementOf(renderable)));
 * ```
 */
export function elementOf(renderable: BaseRenderable | null | undefined): OpenTUIElement | null {
	// Boundary: the renderer's own node, which an app sees as an element.
	return renderable ? (ownerOf(renderable) as unknown as OpenTUIElement | null) : null;
}
