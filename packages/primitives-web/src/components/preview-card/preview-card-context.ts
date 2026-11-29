// PreviewCard's contexts: defined here, on the web, and typed for the web. Core never reads a
// context. The contexts PreviewCard shares with other popups (the popup tree and its nodes, the
// portal) are the popup and portal jobs'.

import { defineContext } from "@sohedra/primitives-core/foundation/kernel";
import type { PopupPortalStore } from "@sohedra/primitives-core/foundation/popup";
import type { PositionerStore } from "@sohedra/primitives-core/foundation/position";
import type { PreviewCardStore } from "@sohedra/primitives-core/preview-card";

import type { WebTypes } from "../../foundation/kernel/index.js";

/** The preview card a part sits in: PreviewCard.Root sets its store. */
export const PreviewCardRootContext =
	defineContext<PreviewCardStore<unknown, WebTypes>>("PreviewCard.Root");

/** The Positioner a part sits in: PreviewCard.Positioner sets its measured state. */
export const PreviewCardPositionerContext =
	defineContext<PositionerStore<WebTypes>>("PreviewCard.Positioner");

/**
 * The Portal a part sits in: PreviewCard.Portal sets its store, which says whether it keeps the
 * popup mounted.
 */
export const PreviewCardPortalContext =
	defineContext<PopupPortalStore<WebTypes>>("PreviewCard.Portal");
