// The fixed choices of this component's popup: its row of the popup behavior, which its store is
// built with. Choices that follow live state are answers the store gives instead.

import type { PopupBehavior } from "../../foundation/popup/index.js";

/** Preview Card's row of the popup behavior: the fixed choices its popup store is built with. */
export const PREVIEW_CARD_BEHAVIOR = {
	outsidePress: "sloppy",
	hover: { mouseOnly: true, delay: "enter" },
	instantType: "hover",
	side: "bottom",
	positioner: { inertWhileClosed: true, passesPointerWhileClosed: true },
	trigger: { opensOnFocus: true },
	lostTrigger: "close",
	payloadWithoutTrigger: "drop",
} as const satisfies PopupBehavior;
