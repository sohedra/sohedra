import type { Component } from "svelte";

import type { PageProps } from "../shared/page/mount-page.ts";

type Load = () => Promise<{ readonly default: Component<PageProps> }>;

/** How to load each component's copy for the main thread, by its copy for the background. */
const copies = new WeakMap<object, Load>();

/** Every component's module calls this, as the test runner's plugin compiles it. */
export function hasMainThreadCopy(component: object, load: Load): void {
	copies.set(component, load);
}

export async function mainThreadCopy(
	component: Component<PageProps>,
): Promise<Component<PageProps>> {
	const load = copies.get(component);
	if (load === undefined) {
		throw new Error(
			"render needs a component of a .svelte file, compiled by svelteLynx() of @sohedra/svelte-lynx/testing/rstest or /testing/vitest.",
		);
	}
	return (await load()).default;
}
