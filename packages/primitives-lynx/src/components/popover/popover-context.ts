// Popover's contexts, typed for Lynx: the store, the popup tree it shares with the popovers nested
// in it, and the nearest popup's node in that tree.
import { defineContext } from "@sohedra/primitives-core/foundation/kernel";
import type { PopupTree } from "@sohedra/primitives-core/foundation/popup-base";
import type { PopoverStore } from "@sohedra/primitives-core/popover";

import type { LynxTypes } from "../../foundation/kernel/index.js";

/** The popover a part sits in: Popover.Root sets its store. */
export const PopoverRootContext = defineContext<PopoverStore<unknown, LynxTypes>>("Popover.Root");

/** The popup tree: the outermost Popover.Root makes it, and the nested ones join it. */
export const PopupTreeContext = defineContext<
	PopupTree<LynxTypes>,
	PopupTree<LynxTypes> | undefined
>("Popover.Root", { fallback: undefined });

/** The id of the nearest popup's node: Popover.Popup sets it for the popups nested in it. */
export const PopupNodeContext = defineContext<string, string | undefined>("Popover.Popup", {
	fallback: undefined,
});
