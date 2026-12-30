import type { CliRenderer, MouseEvent, Renderable } from "@opentui/core";
import type { Point } from "@sohedra/primitives-core/foundation/kernel";

import { isOnInner, isPressable } from "../button/index.js";
import { startPress } from "../kernel/index.js";

/** What a cell counts for in core's swipes, whose distances and speeds are a page's: a usual cell's pixels. */
const CELL = { x: 8, y: 16 };

/** So many cells, as core's swipes count them. */
export const toPixels = ({ x, y }: Point): Point => ({ x: x * CELL.x, y: y * CELL.y });

/** So many pixels of a swipe, in whole cells. */
export const toCells = ({ x, y }: Point): Point => ({
	x: Math.round(x / CELL.x),
	y: Math.round(y / CELL.y),
});

/** Whether a press on `box` is for it: a button, a field or a list, say. */
const isControl = (box: Renderable) => box.focusable || isPressable(box);

/**
 * Whether `press` may drag the box that hears it: not one on a control in the box or on a part that `isKept`
 * says, nor one that something prevented, as a slider does. One that may selects no text.
 */
export function startsSwipe(
	renderer: CliRenderer,
	press: MouseEvent,
	isKept: (box: Renderable) => boolean = () => false,
): boolean {
	if (press.button !== 0 || press.defaultPrevented) return false;
	if (isOnInner(press, (box) => isControl(box) || isKept(box))) return false;
	startPress(renderer, press);
	return true;
}
