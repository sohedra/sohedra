import type { MouseEvent } from "@opentui/core";
import type { SelectStore } from "@sohedra/primitives-core/select";

import { pointOf } from "../../foundation/hover/index.js";
import type { OpenTUITypes, Props } from "../../foundation/kernel/index.js";

/**
 * Tells the select how far a press on its trigger or on an item is dragged: after a drag, an item it is
 * released on is chosen at once. The box it began on has the mouse until then.
 */
export function selectDragProps(select: SelectStore<OpenTUITypes>): Props {
	let y = 0;
	return {
		onMouseDown: (event: MouseEvent) => (y = pointOf(event).clientY),
		onMouseDrag(event: MouseEvent) {
			const { clientY } = pointOf(event);
			select.mouseUp.dragged(clientY - y);
			y = clientY;
		},
	};
}
