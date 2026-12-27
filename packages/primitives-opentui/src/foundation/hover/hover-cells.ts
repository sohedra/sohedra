// The mouse in the terminal, as core's hover math reads it: that counts in pixels, so a cell is given
// the size of one in pixels.
import type { MouseEvent, Renderable } from "@opentui/core";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

const CELL_WIDTH = 8;
const CELL_HEIGHT = 16;

/** Boundary: triggers and popups are boxes, or what a `render` snippet put in their place. */
export const boxOf = (element: OpenTUIElement | null) =>
	(element?.renderable ?? null) as Renderable | null;

/** The middle of the cell the mouse is in. */
export function pointOf(event: Pick<MouseEvent, "x" | "y">): {
	readonly clientX: number;
	readonly clientY: number;
} {
	return { clientX: (event.x + 0.5) * CELL_WIDTH, clientY: (event.y + 0.5) * CELL_HEIGHT };
}

/** The place and size of `renderable`. */
export function rectOf({ screenX, screenY, width, height }: Renderable) {
	const left = screenX * CELL_WIDTH;
	const top = screenY * CELL_HEIGHT;
	const size = { width: width * CELL_WIDTH, height: height * CELL_HEIGHT };
	return { left, top, ...size, right: left + size.width, bottom: top + size.height };
}
