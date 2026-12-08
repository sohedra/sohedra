// The renderer an app draws with, for its components, through Svelte's context.

import type { CliRenderer, KeyEvent } from "@opentui/core";
import { getContext, onMount } from "svelte";

import { sohedraError } from "../shared/index.ts";

const RENDERER = Symbol("@sohedra/binding-opentui renderer");

/** `context` with the renderer added, for `mount`. */
export function withRenderer(
	context: ReadonlyMap<unknown, unknown> | undefined,
	renderer: CliRenderer,
): Map<unknown, unknown> {
	return new Map(context).set(RENDERER, renderer);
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
 * Calls `handler` with every key the terminal sends while the component is mounted, before the
 * focused element gets it. Call it while a component starts.
 *
 * ```ts
 * onKey((key) => { if (key.name === "q") app.unmount(); });
 * ```
 */
export function onKey(handler: (key: KeyEvent) => void): void {
	const { keyInput } = useRenderer();
	onMount(() => {
		keyInput.on("keypress", handler);
		return () => keyInput.off("keypress", handler);
	});
}
