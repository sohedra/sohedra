import type { DismissPopupView } from "@sohedra/primitives-core/foundation/dismiss";
import type { LynxElement, LynxEvent, LynxTouchEvent } from "@sohedra/svelte-lynx";

import type { LynxTypes } from "../kernel/index.js";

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

/** Where a popup is among those it is nested in: a popup without a tree is in none. */
export type NestedPopupView = Partial<Pick<DismissPopupView<LynxTypes>, "tree" | "nodeId">>;

/** What the Root's side of dismissal reads of its popup: its dismissal, and its popup's view. */
export interface DismissRootView extends DismissPopupView<LynxTypes> {
	readonly popupElement: LynxElement | null;
}
