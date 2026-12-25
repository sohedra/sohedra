import type { BaseRenderable, CliRenderer } from "@opentui/core";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";
import { getContext } from "svelte";

import { elementFor } from "../elements/element-tree.ts";
import { sohedraError } from "../shared/index.ts";

/** The contexts a component gets, as `getAllContexts()` returns them. */
// oxlint-disable-next-line typescript/no-explicit-any -- Svelte's own type of a context
export type Contexts = Map<any, any>;

const RENDERER = Symbol("@sohedra/svelte-opentui renderer");

/** `context` with the renderer added, for `mount`. */
export function withRenderer(context: Contexts | undefined, renderer: CliRenderer): Contexts {
	return new Map(context).set(RENDERER, renderer);
}

/** The renderer that `context` holds, if it comes from a component of an app. */
export function rendererIn(context: Contexts | undefined): CliRenderer | undefined {
	return context?.get(RENDERER) as CliRenderer | undefined;
}

/**
 * The renderer the app draws with: its size, its keys, its focus, its console. Call it while a
 * component starts, in an app `render` started; anywhere else it throws.
 */
export function useRenderer(): CliRenderer {
	const renderer = getContext<CliRenderer | undefined>(RENDERER);
	if (!renderer) throw sohedraError("no_renderer", {});
	return renderer;
}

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
	// Boundary: the binding's own node, which an app sees as an element.
	return renderable ? (elementFor(renderable) as OpenTUIElement | null) : null;
}
