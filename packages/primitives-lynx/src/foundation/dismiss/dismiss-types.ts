import type { LynxEvent } from "@sohedra/svelte-lynx";

/** A close request on its way: every open popup hears `claim` before any hears `answer`. */
export type CloseRequests = {
	claim: LynxEvent;
	answer: LynxEvent;
};
