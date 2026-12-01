// What a popup inside a composite widget (a toolbar, a menubar) does with the keys the widget acts
// on: it stops their propagation, so the widget doesn't move its tab stop while the popup's
// content still handles them.
import { ROVING_KEYS } from "@sohedra/primitives-core/foundation/composite";
import type { KeyboardEventHandler } from "svelte/elements";

import type { Props } from "../kernel/index.js";

/** For a popup element: keeps the composite widget's keys from reaching a widget around it. */
export function createCompositeKeyStop(): Props {
	const onkeydown: KeyboardEventHandler<HTMLElement> = (event) => {
		if (ROVING_KEYS.indexOf(event.key) !== -1) {
			event.stopPropagation();
		}
	};
	return { onkeydown };
}
