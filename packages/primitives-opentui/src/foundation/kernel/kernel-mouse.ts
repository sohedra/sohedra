import type { CliRenderer, MouseEvent, Renderable } from "@opentui/core";

/** The box a mouse handler was given to. Boundary: OpenTUI sets it while the handler runs. */
const boxOf = (event: MouseEvent): Renderable => event.currentTarget as Renderable;

/** Whether the mouse is on `box`: the one the handler was given to, unless it says another. */
export function isMouseOver(event: MouseEvent, box = boxOf(event)): boolean {
	const { x, y } = event;
	return x >= box.x && x < box.x + box.width && y >= box.y && y < box.y + box.height;
}

/** Whether `target`, what a mouse event is on, is `box` or in it. */
export function isWithin(target: Renderable | null, box: Renderable): boolean {
	for (let at = target; at; at = at.parent) {
		if (at === box) return true;
	}
	return false;
}

/**
 * Gives the box the handler was given to the mouse until its button goes up, wherever it goes: call it from the press. OpenTUI
 * does so itself on the first drag, but not for a press on a text, which selects the text instead.
 *
 * @workaround opentui-mouse-capture kind=opentui-gap delete-when="OpenTUI lets a renderable capture the mouse, or keeps a press on a text from selecting it"
 */
export function captureMouse(renderer: CliRenderer, press: MouseEvent): void {
	renderer.clearSelection();
	// Boundary: OpenTUI keeps who has the mouse in a private field.
	(renderer as unknown as { capturedRenderable: Renderable }).capturedRenderable = boxOf(press);
}
