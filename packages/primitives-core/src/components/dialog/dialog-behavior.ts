// The fixed choices of this component's popup: its row of the popup behavior, which its store is
// built with. Choices that follow live state are answers the store gives instead.

import type { PopupBehavior } from "../../foundation/popup/index.js";

/** Dialog's row of the popup behavior: the fixed choices its popup store is built with. */
export const DIALOG_BEHAVIOR = {
	outsidePress: { mouse: "intentional", touch: "sloppy" },
	restoreFocus: "popup",
	initialFocus: "popup-on-touch",
	trigger: { recordsOpenMethod: true, opensOnPress: true },
	placedBy: "popup",
} as const satisfies PopupBehavior;

/** Drawer's row of the popup behavior: the fixed choices its popup store is built with. */
export const DRAWER_BEHAVIOR = {
	outsidePress: { mouse: "intentional", touch: "sloppy" },
	restoreFocus: "popup",
	initialFocus: "popup",
	trigger: { recordsOpenMethod: true, opensOnPress: true },
	placedBy: "popup",
} as const satisfies PopupBehavior;
