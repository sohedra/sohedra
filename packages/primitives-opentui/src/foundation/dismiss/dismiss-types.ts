import type { MouseEvent } from "@opentui/core";
import type { DismissPopupView } from "@sohedra/primitives-core/foundation/dismiss";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

import type { OpenTUITypes } from "../kernel/index.js";

/** What the Root's side of dismissal reads of its popup: its dismissal, and its popup's box. */
export interface DismissRootView extends DismissPopupView<OpenTUITypes> {
	/** The Popup part's box, where a press inside the popup is claimed. */
	readonly popupElement: OpenTUIElement | null;
}

/** What a popup kind says of its dismissal once, when its Root starts. */
export interface DismissRootFixed {
	/** The kind's own test of a press outside its popup: whether it closes the popup. */
	readonly dismissible?: ((event: MouseEvent) => boolean) | undefined;
}
