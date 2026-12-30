// ScrollArea's context, typed for the terminal: the Root sets its store for the parts inside it.
import { defineContext } from "@sohedra/primitives-core/foundation/kernel";
import type { ScrollAreaStore } from "@sohedra/primitives-core/scroll-area";

import type { OpenTUITypes } from "../../foundation/kernel/index.js";

/** The scroll area the parts below belong to. */
export const ScrollAreaRootContext =
	defineContext<ScrollAreaStore<OpenTUITypes>>("ScrollArea.Root");
