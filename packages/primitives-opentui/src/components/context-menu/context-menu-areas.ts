import type { CliRenderer, MouseEvent, Renderable } from "@opentui/core";
import type { Scheduler } from "@sohedra/primitives-core/foundation/kernel";
import { elementOf } from "@sohedra/svelte-opentui";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

import { lastPress } from "../../foundation/kernel/index.js";

/** The right mouse button, as OpenTUI counts them. */
export const RIGHT_BUTTON = 2;

/** Each area with a context menu, and what a press on it does. */
const areas = new WeakMap<OpenTUIElement, (event: MouseEvent) => void>();
/** The presses handed on once their button was up again. */
const overPresses = new WeakSet<MouseEvent>();

/** Notes that `element` has a context menu, and hears a press by `pressed`, until the returned stop. */
export function addContextMenuArea(
	element: OpenTUIElement,
	pressed: (event: MouseEvent) => void,
): () => void {
	areas.set(element, pressed);
	return () => {
		areas.delete(element);
	};
}

/** Whether the button of `press`, which a backdrop handed on, is up already. */
export const isPressOver = (press: MouseEvent): boolean => overPresses.has(press);

/** The innermost area around `at`. */
export function contextMenuAreaAround(at: Renderable | null): OpenTUIElement | null {
	for (let box = at; box; box = box.parent) {
		const element = elementOf(box);
		if (element && areas.has(element)) return element;
	}
	return null;
}

/**
 * Hands a right click that fell on a menu's backdrop to the areas below, as in a browser: that asks what is
 * under the mouse once the menu has closed.
 */
export function passRightClick(renderer: CliRenderer, scheduler: Scheduler, event: MouseEvent) {
	const app = lastPress(renderer);
	const { release } = app;
	const handOn = () => {
		const hit = renderer.hitTest(event.x, event.y);
		// Boundary: the root's class is a Renderable, which knows each one by its number.
		const { renderablesByNumber } = renderer.root.constructor as typeof Renderable;
		const target = renderablesByNumber.get(hit) ?? null;
		// Boundary: OpenTUI's classes come from the binding alone, and an event takes another's facts.
		const press = new (event.constructor as typeof MouseEvent)(target, event);
		if (app.release !== release) {
			overPresses.add(press);
		}
		let area = contextMenuAreaAround(target);
		while (area && !press.propagationStopped) {
			// Boundary: an attached area is a box, which has its renderable.
			const box = area.renderable as Renderable;
			// Boundary: OpenTUI sets it on the way up, but types it for those who read it.
			(press as { currentTarget: Renderable | null }).currentTarget = box;
			areas.get(area)!(press);
			area = contextMenuAreaAround(box.parent);
		}
	};
	// The next frame is drawn without the menu, and only then does OpenTUI know.
	scheduler.frame(() => scheduler.frame(handOn));
}
