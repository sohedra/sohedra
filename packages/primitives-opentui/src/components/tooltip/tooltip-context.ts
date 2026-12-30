// Tooltip's contexts: defined here, and typed for the terminal. Core never reads a context.
// The contexts Tooltip shares with other popups (the popup tree and its nodes, the portal) are the
// popup and portal jobs'.

import { defineContext } from "@sohedra/primitives-core/foundation/kernel";
import type { PopupPortalStore } from "@sohedra/primitives-core/foundation/popup";
import type { PositionerStore } from "@sohedra/primitives-core/foundation/position";
import {
	DEFAULT_DELAY_GROUP,
	type TooltipDelayGroup,
	type TooltipStore,
} from "@sohedra/primitives-core/tooltip";

import type { OpenTUITypes } from "../../foundation/kernel/index.js";

/** The tooltip a part sits in: Tooltip.Root sets its store. */
export const TooltipRootContext =
	defineContext<TooltipStore<unknown, OpenTUITypes>>("Tooltip.Root");

/** The Positioner a part sits in: Tooltip.Positioner sets its measured state. */
export const TooltipPositionerContext =
	defineContext<PositionerStore<OpenTUITypes>>("Tooltip.Positioner");

/**
 * The Portal a part sits in: Tooltip.Portal sets its store, which says whether it keeps the popup
 * mounted.
 */
export const TooltipPortalContext = defineContext<PopupPortalStore<OpenTUITypes>>("Tooltip.Portal");

/** The delay group of a Tooltip.Provider; tooltips outside one share the default group. */
export const TooltipProviderContext = defineContext<TooltipDelayGroup>("Tooltip.Provider", {
	fallback: DEFAULT_DELAY_GROUP,
});
