import type { CliRenderer } from "@opentui/core";

/** Under this name for the whole process: a program that runs again has another copy of this module. */
const SHOWING_APPS = "@sohedra/svelte-opentui renderers with an app";

// Boundary: the types of `globalThis` hold no names of ours.
const shared = globalThis as { [SHOWING_APPS]?: Set<CliRenderer> };
const renderers = (shared[SHOWING_APPS] ??= new Set());

/** Keeps the renderer of an app for `endRunningApps`, until it is destroyed. */
export function noteRenderer(renderer: CliRenderer): void {
	renderers.add(renderer);
	const forget = (): boolean => renderers.delete(renderer);
	renderer.closed.then(forget, forget);
}

/**
 * Destroys the renderer of every app of the process, and the apps with them. For hot reload, before
 * it runs the whole program again: a terminal takes one renderer at a time.
 */
export async function endRunningApps(): Promise<void> {
	const ending = [...renderers];
	for (const renderer of ending) {
		renderer.destroy();
	}
	await Promise.allSettled(ending.map(({ closed }) => closed));
}

// Boundary: only Vite's dev server has `import.meta.hot`, and Node's types don't know it.
const { hot } = import.meta as {
	hot?: { on(event: "vite:beforeFullReload", listener: () => Promise<void>): void };
};
hot?.on("vite:beforeFullReload", endRunningApps);
