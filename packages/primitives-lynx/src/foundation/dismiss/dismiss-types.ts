import type { LynxEvent, LynxTouchEvent } from "@sohedra/svelte-lynx";

/** A close request on its way: every open popup hears `claim` before any hears `answer`. */
export type CloseRequests = {
	claim: LynxEvent;
	answer: LynxEvent;
};

/** What a popup kind says of its dismissal once, when its Root starts. */
export interface DismissRootFixed {
	/** The kind's own test of a press outside its popup: whether it closes the popup. */
	readonly dismissible?: ((event: LynxTouchEvent) => boolean) | undefined;
}
