// What asks a popup to close without a tap, Android's Back above all. The phone asks the overlay on
// top, whose popup may not be the one to close, so every open popup claims the request before any
// answers, as they do for Escape on the web.
import { Emitter } from "@sohedra/primitives-core/foundation/kernel";
import type { LynxEvent } from "@sohedra/svelte-lynx";

import type { CloseRequests } from "./dismiss-types.js";

/** One page runs on a background, so its popups share one set of listeners. */
export const closeRequests: Emitter<CloseRequests> = new Emitter<CloseRequests>();

/** An overlay was asked to close: the highest open popup answers. */
export function requestClose(event: LynxEvent): void {
	closeRequests.emit("claim", event);
	closeRequests.emit("answer", event);
}
