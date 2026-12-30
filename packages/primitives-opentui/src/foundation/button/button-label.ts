import type { MouseEvent } from "@opentui/core";

import { isOnInner, isPressable } from "./button-pressable.js";

/**
 * A label's `onMouseDown`: a press with the main button runs `press`, but one on a button or a switch in the
 * label is that part's own.
 */
export function labelPress(press: (event: MouseEvent) => void): (event: MouseEvent) => void {
	return (event) => {
		if (event.button !== 0 || isOnInner(event, isPressable)) return;
		press(event);
		// Else OpenTUI puts focus on what is around the label, a scrollbox say.
		event.preventDefault();
	};
}
