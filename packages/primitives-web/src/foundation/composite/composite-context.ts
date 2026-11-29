// The roving tab stop a composite widget's items register with: Toolbar.Root and a ToggleGroup
// outside a toolbar set it; their items, and the buttons inside it, read it.
import type { RovingFocus } from "@sohedra/primitives-core/foundation/composite";
import { defineContext } from "@sohedra/primitives-core/foundation/kernel";

import type { WebTypes } from "../kernel/index.js";

/** The roving tab stop of the composite widget around a part, or `null` outside one. */
export const CompositeRootContext = defineContext<RovingFocus<WebTypes>>("Toolbar.Root");
