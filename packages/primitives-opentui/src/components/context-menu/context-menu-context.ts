// ContextMenu's context, typed for the terminal. Its menu is Menu's, so the menu's parts read Menu's contexts.
import { defineContext } from "@sohedra/primitives-core/foundation/kernel";
import type { ContextMenuRootView } from "@sohedra/primitives-core/menu";

import type { OpenTUITypes } from "../../foundation/kernel/index.js";

/** The context menu a part sits in: ContextMenu.Root sets its store. */
export const ContextMenuRootContext =
	defineContext<ContextMenuRootView<OpenTUITypes>>("ContextMenu.Root");
