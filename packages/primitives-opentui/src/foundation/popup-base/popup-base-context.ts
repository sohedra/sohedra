// The popup tree's contexts in the terminal; core never reads a context. The outermost popup Root creates the
// tree and nested Roots join it; the node context holds the nearest node's id.

import { defineContext } from "@sohedra/primitives-core/foundation/kernel";
import type { PopupTree } from "@sohedra/primitives-core/foundation/popup-base";

import type { OpenTUITypes } from "../kernel/index.js";

/** The tree nested popups share; the outermost popup Root creates it. */
export const PopupTreeContext = defineContext<PopupTree<OpenTUITypes>>("Root");

/** The id of the nearest enclosing popup node (a Positioner), for its nested popups. */
export const PopupNodeContext = defineContext<string>("Positioner");
