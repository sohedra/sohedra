// The roving tab stop a composite widget's items register with: Toolbar.Root, a ToggleGroup outside
// a toolbar and NavigationMenu's lists set it; their items read it. Buttons read whether they are
// in a composite, which Tabs.List also says.
import type {
	CompositeItemMetadata,
	RovingFocus,
} from "@sohedra/primitives-core/foundation/composite";
import { defineContext } from "@sohedra/primitives-core/foundation/kernel";

import type { WebTypes } from "../kernel/index.js";

/** The roving tab stop of the composite widget around a part, or `null` outside one. */
export const CompositeRootContext =
	defineContext<RovingFocus<WebTypes, CompositeItemMetadata>>("Toolbar.Root");

/** Whether a part sits in a composite widget whose items aren't composite items (Tabs.List). */
export const InCompositeContext = defineContext<boolean>("Tabs.List", { fallback: false });
