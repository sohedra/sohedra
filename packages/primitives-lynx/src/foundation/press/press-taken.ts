import type { LynxEvent } from "@sohedra/svelte-lynx";

import { sameEvent } from "../kernel/index.js";

let taken: LynxEvent | undefined;

/**
 * A control holds the press that begins with this event, such as a slider its finger. The parts around it
 * hear the event next: they ask {@link isPressTaken}.
 */
export function takePress(event: LynxEvent): void {
	taken = sameEvent(event);
}

/** Whether a control inside holds this press. */
export const isPressTaken = (event: LynxEvent): boolean => taken === sameEvent(event);
