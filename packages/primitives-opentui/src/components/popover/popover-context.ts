// Popover's contexts, typed for the terminal: each part sets its store for the parts inside it.
import { defineContext } from "@sohedra/primitives-core/foundation/kernel";
import type { PopupPortalStore } from "@sohedra/primitives-core/foundation/popup";
import type { PositionerStore } from "@sohedra/primitives-core/foundation/position";
import type { PopoverStore } from "@sohedra/primitives-core/popover";

import type { OpenTUITypes } from "../../foundation/kernel/index.js";

/** The popover a part sits in: Popover.Root sets its store. */
export const PopoverRootContext =
	defineContext<PopoverStore<unknown, OpenTUITypes>>("Popover.Root");

/** The Portal a part sits in, which says whether it keeps the popup mounted. */
export const PopoverPortalContext = defineContext<PopupPortalStore<OpenTUITypes>>("Popover.Portal");

/** The Positioner a part sits in: Popover.Positioner sets its measured state. */
export const PopoverPositionerContext =
	defineContext<PositionerStore<OpenTUITypes>>("Popover.Positioner");

/**
 * The Popup a part sits in: Popover.Popup sets its popover's store. A Close part counts only
 * inside one (a modal popover traps focus only with a Close part inside its Popup).
 */
export const PopoverPopupContext =
	defineContext<PopoverStore<unknown, OpenTUITypes>>("Popover.Popup");
