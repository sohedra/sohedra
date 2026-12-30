import type { CliRenderer, MouseEvent } from "@opentui/core";

import { rootOf } from "../elements/element-tree.ts";
import svelteRenderer from "../elements/renderer.ts";

/**
 * Has the terminal tell of the mouse's releases again after one was lost. A right click opens a menu of its
 * own in VS Code's terminal, which takes the release, and from then on the terminal tells of none: no click
 * ends. It starts afresh once an app turns the mouse off and on. Returns what stops this.
 *
 * @workaround lost-mouse-release kind=tooling delete-when="VS Code's terminal, xterm.js, goes on telling of releases after it missed one"
 */
export function recoverReleases(renderer: CliRenderer): () => void {
	let isDown = false;
	const listeners = {
		MouseDown: () => void (isDown = true),
		MouseUp: () => void (isDown = false),
		// With a button down, OpenTUI calls it a drag.
		MouseMove(event: MouseEvent) {
			if (!isDown || event.type !== "move") return;
			isDown = false;
			if (renderer.useMouse) {
				renderer.useMouse = false;
				renderer.useMouse = true;
			}
		},
	};
	const root = rootOf(renderer.root);
	const stop = new AbortController();
	for (const [name, listener] of Object.entries(listeners)) {
		// Boundary: Svelte types a handler of any event; each of these takes its own.
		svelteRenderer.addEventListener(root, name, listener as never, { signal: stop.signal });
	}
	return () => stop.abort();
}
