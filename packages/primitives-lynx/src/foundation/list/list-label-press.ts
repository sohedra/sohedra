import type { LynxElement, LynxTouchEvent } from "@sohedra/svelte-lynx";

import { isPhone, lynxPlatform } from "../kernel/index.js";

/** What opens the popup of each trigger, for its label. */
const openers = new WeakMap<LynxElement, (event: LynxTouchEvent) => void>();

/** Keeps what opens the popup of the trigger `element`, for `pressListLabel`. */
export function attachOpener(element: LynxElement, open: (event: LynxTouchEvent) => void): void {
	openers.set(element, open);
}

/**
 * The label of `control` was pressed: the control takes the focus. A phone focuses no trigger, so there
 * the popup opens.
 */
export function pressListLabel(control: LynxElement | null, event: LynxTouchEvent): void {
	if (!control) return;
	const open = openers.get(control);
	if (isPhone() && open) {
		open(event);
	} else {
		lynxPlatform.focus.focus(control);
	}
}
