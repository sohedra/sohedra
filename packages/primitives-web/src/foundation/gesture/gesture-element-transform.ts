import type { SwipeTransform } from "@sohedra/primitives-core/foundation/gesture";

import { ownerWindow } from "../kernel/index.js";

/**
 * The 2D translation and scale of an element's computed `transform` matrix. The `translate`,
 * `rotate` and `scale` longhands are separate properties and don't show in it.
 */
export function getElementTransform(element: HTMLElement): SwipeTransform {
	const transform = ownerWindow(element).getComputedStyle(element).transform;
	let x = 0;
	let y = 0;
	let scale = 1;
	if (transform && transform !== "none") {
		const matrix = transform.match(/matrix(?:3d)?\(([^)]+)\)/);
		if (matrix) {
			const values = matrix[1].split(", ").map(Number.parseFloat);
			if (values.length === 6) {
				x = values[4];
				y = values[5];
				scale = Math.sqrt(values[0] * values[0] + values[1] * values[1]);
			} else if (values.length === 16) {
				x = values[12];
				y = values[13];
				scale = values[0];
			}
		}
	}
	return { x, y, scale };
}
