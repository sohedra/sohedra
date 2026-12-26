import type { CliRenderer, MouseEvent } from "@opentui/core";
import { elementOf } from "@sohedra/svelte-opentui";
import { on } from "svelte/events";

const presses = new WeakMap<CliRenderer, { last: MouseEvent | null }>();

/**
 * The last mouse press that reached the root of `renderer`'s app, kept up to date. Call it while a
 * component starts.
 */
export function lastPress(renderer: CliRenderer): { readonly last: MouseEvent | null } {
	const known = presses.get(renderer);
	if (known) return known;
	const press: { last: MouseEvent | null } = { last: null };
	presses.set(renderer, press);
	// Boundary: Svelte's `on` names the DOM's types; an app that `render` started has its root.
	const root = elementOf(renderer.root) as never;
	on(root, "MouseDown", ((event: MouseEvent) => (press.last = event)) as never);
	return press;
}
