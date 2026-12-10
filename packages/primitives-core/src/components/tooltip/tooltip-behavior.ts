// The fixed choices of this component's popup: its row of the popup behavior, which its store is
// built with. Choices that follow live state are answers the store gives instead.

import type { PopupBehavior } from "../../foundation/popup/index.js";

/** Tooltip's row of the popup behavior: the fixed choices its popup store is built with. */
export const TOOLTIP_BEHAVIOR = {
	outsidePress: "sloppy",
	hover: { mouseOnly: true, delay: "rest" },
	instantType: "hover",
	side: "top",
	trigger: { opensOnFocus: true, closesOnPress: true },
	lostTrigger: "close",
	payloadWithoutTrigger: "drop",
} as const satisfies PopupBehavior;
