// The fixed choices of this component's popup: its row of the popup behavior, which its store is
// built with. Choices that follow live state are answers the store gives instead.

import type { PopupBehavior } from "../../foundation/popup/index.js";

/** Menu's row of the popup behavior: the fixed choices its popup store is built with. */
export const MENU_BEHAVIOR = {
	outsidePress: "sloppy",
	restoreFocus: true,
	hover: { mouseOnly: true, delay: "rest", batched: true },
	instantType: "press",
	side: "bottom",
	positioner: { inertWhileClosed: true, passesPointerWhileClosed: true },
	trigger: { focusGuards: true, recordsOpenMethod: true, opensOnPress: true },
} as const satisfies PopupBehavior;
