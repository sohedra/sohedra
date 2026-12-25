import type { DismissPopupView } from "@sohedra/primitives-core/foundation/dismiss";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

import type { OpenTUITypes } from "../kernel/index.js";

/** What the Root's side of dismissal reads of its popup: its dismissal, and its popup's box. */
export interface DismissRootView extends DismissPopupView<OpenTUITypes> {
	/** The Popup part's box, where a press inside the popup is claimed. */
	readonly popupElement: OpenTUIElement | null;
}
