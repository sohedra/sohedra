import type { LynxKeyEvent } from "@sohedra/svelte-lynx";

import { sameEvent } from "./kernel-same-event.js";

let taken: LynxKeyEvent | undefined;

/**
 * A control has used this key. The background can't keep it from the elements around the control, which
 * hear it next: they ask {@link isKeyTaken}.
 */
export function takeKey(event: LynxKeyEvent): void {
	taken = sameEvent(event);
}

/** Whether a control inside has used this key. */
export const isKeyTaken = (event: LynxKeyEvent): boolean => taken === sameEvent(event);
