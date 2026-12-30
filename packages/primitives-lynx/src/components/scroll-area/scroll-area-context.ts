// ScrollArea's context, typed for Lynx: the Root sets its store for the parts inside it.
import { defineContext } from "@sohedra/primitives-core/foundation/kernel";
import type { ScrollAreaStore } from "@sohedra/primitives-core/scroll-area";

import type { LynxTypes } from "../../foundation/kernel/index.js";

/** The scroll area the parts below belong to. */
export const ScrollAreaRootContext = defineContext<ScrollAreaStore<LynxTypes>>("ScrollArea.Root");

/** Whether a part sits in a viewport, as the content has to. */
export const ScrollAreaViewportContext = defineContext<true>("ScrollArea.Viewport");
