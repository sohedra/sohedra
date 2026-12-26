// The roving tab stop a composite widget's items register with: a ToggleGroup sets it, and its
// toggles read it. Whether a part is in a composite at all is the button unit's
// `InCompositeContext`, which it sets too.
import type {
	CompositeItemFacts,
	RovingFocus,
} from "@sohedra/primitives-core/foundation/composite";
import { defineContext } from "@sohedra/primitives-core/foundation/kernel";

import type { OpenTUITypes } from "../kernel/index.js";

/** The roving tab stop of the composite widget around a part, or `null` outside one. */
export const CompositeRootContext =
	defineContext<RovingFocus<OpenTUITypes, CompositeItemFacts>>("Toolbar.Root");
