// The fixed choices of this component's popup: its row of the popup behavior, which its store is
// built with. Choices that follow live state are answers the store gives instead.

import type { PopupBehavior } from "../../foundation/popup/index.js";

/** Popover's row of the popup behavior: the fixed choices its popup store is built with. */
export const POPOVER_BEHAVIOR = {
	outsidePress: { mouse: "intentional", touch: "sloppy" },
	restoreFocus: "popup",
	initialFocus: "popup-on-touch",
	hover: { mouseOnly: true, delay: "rest" },
	instantType: "press",
	side: "bottom",
	positioner: { inertWhileClosed: true, passesPointerWhileClosed: true },
	trigger: { recordsOpenMethod: true, focusGuards: true, opensOnPress: true },
} as const satisfies PopupBehavior;
