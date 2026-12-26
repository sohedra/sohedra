import type { CliRenderer, MouseEvent } from "@opentui/core";
import { Emitter } from "@sohedra/primitives-core/foundation/kernel";
import type { PressAndHoldListeners } from "@sohedra/primitives-core/foundation/press";
import { elementOf } from "@sohedra/svelte-opentui";
import { on } from "svelte/events";

import type { Releases } from "./press-types.js";

const releases = new WeakMap<CliRenderer, Releases>();

/** Tells of each mouse button that goes up in the app of `renderer`. */
function releasesOf(renderer: CliRenderer): Releases {
	const known = releases.get(renderer);
	if (known) return known;
	const made: Releases = new Emitter();
	releases.set(renderer, made);
	// Boundary: Svelte's `on` names the DOM's types; an app that `render` started has its root.
	const root = elementOf(renderer.root) as never;
	on(root, "MouseUp", ((event: MouseEvent) => made.emit("release", event)) as never);
	return made;
}

/**
 * The terminal's press-and-hold listeners: the release is a mouse button going up anywhere in the
 * app of `renderer`. `wrap` turns it into the gesture's input. A terminal opens no menu of its own.
 * Call it while a component starts.
 */
export function pressAndHoldListeners<E>(
	renderer: CliRenderer,
	wrap: (event: MouseEvent) => E,
): PressAndHoldListeners<E> {
	const app = releasesOf(renderer);
	return {
		listenForRelease(release) {
			const stop = app.on("release", (event) => {
				stop();
				release(wrap(event));
			});
			return stop;
		},
		blockContextMenu: () => () => {},
	};
}
