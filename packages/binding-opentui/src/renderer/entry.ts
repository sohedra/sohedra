// The module every compiled component imports as its custom renderer
// (`@sohedra/binding-opentui/internal/renderer`): Svelte reads its default export.

import { createRenderer } from "svelte/renderer";
import type { Renderer } from "svelte/renderer";

import { createOpenTUIRenderer } from "./renderer.ts";
import type { OpenTUINodes, OpenTUIRenderer } from "./renderer.ts";

/** The renderer every component of the app shares; `rootOf` gives `mount` its target. */
export const openTUIRenderer: OpenTUIRenderer = createOpenTUIRenderer();

const renderer: Renderer<OpenTUINodes> = createRenderer<OpenTUINodes>(openTUIRenderer);

export default renderer;
