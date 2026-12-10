// The fixed choices of this component's popup: its row of the popup behavior, which its store is
// built with. Choices that follow live state are answers the store gives instead.

import type { PopupBehavior } from "../../foundation/popup/index.js";

/** Combobox's row of the popup behavior: the fixed choices its popup store is built with. */
export const COMBOBOX_BEHAVIOR = {
	// The software keyboard shrinks the visual viewport: a touch outside may be a scroll.
	outsidePress: { mouse: "sloppy", touch: "intentional" },
	restoreFocus: true,
	initialFocus: "popup-on-touch",
	instantType: "press",
	side: "bottom",
	positioner: { inertWhileClosed: true, passesPointerWhileClosed: true },
} as const satisfies PopupBehavior;
