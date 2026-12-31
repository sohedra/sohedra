import type { CliRenderer, MouseEvent } from "@opentui/core";
import { elementOf } from "@sohedra/svelte-opentui";
import { on } from "svelte/events";

import type { LastPress } from "./kernel-types.js";

const presses = new WeakMap<CliRenderer, LastPress>();

/**
 * The last mouse press that reached the root of `renderer`'s app, kept up to date. Call it while a
 * component starts.
 */
export function lastPress(renderer: CliRenderer): Readonly<LastPress> {
	const known = presses.get(renderer);
	if (known) return known;
	const press: LastPress = { last: null, isLatest: false, release: null };
	presses.set(renderer, press);
	const onMouseDown = (event: MouseEvent) => {
		press.last = event;
		press.isLatest = true;
	};
	const onMouseUp = (event: MouseEvent) => void (press.release = event);
	// Boundary: Svelte's `on` names the DOM's types; an app that `render` started has its root.
	const root = elementOf(renderer.root) as never;
	on(root, "MouseDown", onMouseDown as never);
	on(root, "MouseUp", onMouseUp as never);
	// Before every other listener, which may move focus for that key.
	renderer.keyInput.prependListener("keypress", () => (press.isLatest = false));
	return press;
}

/** Notes a press on an element whose own handler may keep it from the app's root. */
export function notePress(renderer: CliRenderer): void {
	const press = presses.get(renderer);
	if (press) {
		press.isLatest = true;
	}
}

/** Whether the app was last used with the mouse, not with a key. */
export const isMouseInUse = (renderer: CliRenderer): boolean =>
	presses.get(renderer)?.isLatest ?? false;
