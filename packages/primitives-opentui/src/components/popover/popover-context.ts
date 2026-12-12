// Popover's contexts, typed for the terminal. Core never reads a context. Popover.Root sets its
// store and the popup tree, Popover.Portal its store, Popover.Positioner its store and the popup's
// node in the tree, for the popovers nested in it, Popover.Popup its popover's store.
import { defineContext } from "@sohedra/primitives-core/foundation/kernel";
import type { PopupPortalStore } from "@sohedra/primitives-core/foundation/popup";
import type { PopupTree } from "@sohedra/primitives-core/foundation/popup-base";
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

/** The popup tree: the outermost Popover.Root makes it, and the nested ones join it. */
export const PopupTreeContext = defineContext<
	PopupTree<OpenTUITypes>,
	PopupTree<OpenTUITypes> | undefined
>("Popover.Root", { fallback: undefined });

/** The id of the nearest popup's node: Popover.Positioner sets it for the popups nested in it. */
export const PopupNodeContext = defineContext<string, string | undefined>("Popover.Positioner", {
	fallback: undefined,
});
