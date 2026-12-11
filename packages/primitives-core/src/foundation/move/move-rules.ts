import type { Move, MoveAxes, MoveStep } from "./move-types.js";

/**
 * Where `move` steps along `axes`: Down is forward, Right is forward in left-to-right text and
 * backward in right-to-left text, the ends stay the ends, and a move across the axes or by a page
 * goes nowhere (`null`).
 */
export function getMoveStep(move: Move, axes: MoveAxes, rtl: boolean): MoveStep | null {
	switch (move) {
		case "first":
		case "last":
			return move;
		case "left":
		case "right":
			if (axes === "vertical") {
				return null;
			}
			return (move === "right") !== rtl ? "forward" : "backward";
		case "up":
		case "down":
			if (axes === "horizontal") {
				return null;
			}
			return move === "down" ? "forward" : "backward";
		case "pageUp":
		case "pageDown":
			return null;
	}
}
