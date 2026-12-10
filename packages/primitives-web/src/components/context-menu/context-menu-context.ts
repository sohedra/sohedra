// ContextMenu's context: defined here, on the web, and typed for the web. Its menu is Menu's, so
// the menu's parts read Menu's contexts.

import { defineContext } from "@sohedra/primitives-core/foundation/kernel";
import type { ContextMenuRootView } from "@sohedra/primitives-core/menu";

import type { WebTypes } from "../../foundation/kernel/index.js";

/** The context menu a part sits in: ContextMenu.Root sets its store. */
export const ContextMenuRootContext =
	defineContext<ContextMenuRootView<WebTypes>>("ContextMenu.Root");
