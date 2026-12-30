// The popup tree's contexts on Lynx; core never reads a context. The outermost popup Root creates the
// tree and nested Roots join it; the node context holds the nearest node's id.

import { defineContext } from "@sohedra/primitives-core/foundation/kernel";
import type { PopupTree } from "@sohedra/primitives-core/foundation/popup-base";

import type { LynxTypes } from "../kernel/index.js";
import type { PopupLayerView } from "./popup-base-types.js";

/** The tree nested popups share; the outermost popup Root creates it. */
export const PopupTreeContext = defineContext<PopupTree<LynxTypes>>("Root");

/** The id of the nearest enclosing popup node (a Positioner), for its nested popups. */
export const PopupNodeContext = defineContext<string>("Positioner");

/** Whether the nearest enclosing popup, or one around it, keeps the screen reader inside. */
export const ModalPopupContext = defineContext<{ readonly isModal: boolean }>("Popup");

/** The layer a part is in: a popup's Portal sets it. */
export const PopupLayerContext = defineContext<PopupLayerView>("Portal layer");
