// The fixed choices of this component's popup: its row of the popup behavior, which its store is
// built with. Choices that follow live state are answers the store gives instead.

import type { PopupBehavior } from "../../foundation/popup/index.js";

/** Select's row of the popup behavior: the fixed choices its popup store is built with. */
export const SELECT_BEHAVIOR = {
	outsidePress: "sloppy",
	restoreFocus: true,
	instantType: "press",
	side: "bottom",
	positioner: { inertWhileClosed: true, passesPointerWhileClosed: true },
	openMethod: "kept",
} as const satisfies PopupBehavior;
