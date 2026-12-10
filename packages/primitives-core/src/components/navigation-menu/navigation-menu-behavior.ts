// The fixed choices of this component's popup: its row of the popup behavior, which its store is
// built with. Choices that follow live state are answers the store gives instead.

import type { PopupBehavior } from "../../foundation/popup/index.js";

/** Navigation Menu's row of the popup behavior: the fixed choices its popup store is built with. */
export const NAVIGATION_MENU_BEHAVIOR = {
	outsidePress: "intentional",
	hover: { mouseOnly: false, delay: "rest" },
	side: "bottom",
	positioner: { inertWhileClosed: true },
	closeTrigger: "none",
} as const satisfies PopupBehavior;
