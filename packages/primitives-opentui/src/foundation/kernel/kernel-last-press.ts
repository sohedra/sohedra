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
	const press: LastPress = { last: null, isNow: false };
	presses.set(renderer, press);
	const onMouseDown = (event: MouseEvent) => {
		press.last = event;
		press.isNow = true;
		queueMicrotask(() => (press.isNow = false));
	};
	// Boundary: Svelte's `on` names the DOM's types; an app that `render` started has its root.
	on(elementOf(renderer.root) as never, "MouseDown", onMouseDown as never);
	return press;
}

/** Whether a press is being handled now: OpenTUI then gives focus to what was pressed. */
export const isPressNow = (renderer: CliRenderer): boolean => presses.get(renderer)?.isNow ?? false;
