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
		const values = matrix?.[1]?.split(", ").map(Number.parseFloat) ?? [];
		const [scaleX = 1, skewY = 0] = values;
		if (values.length === 6) {
			[x = 0, y = 0] = values.slice(4);
			scale = Math.sqrt(scaleX * scaleX + skewY * skewY);
		} else if (values.length === 16) {
			[x = 0, y = 0] = values.slice(12);
			scale = scaleX;
		}
	}
	return { x, y, scale };
}
