// Whether a pressable part sits in a composite widget: every composite root says so (Tabs.List),
// and a button reads it to press on the keys the widget's items press on.
import { defineContext } from "@sohedra/primitives-core/foundation/kernel";

/** Whether a part sits in a composite widget; `false` outside one. */
export const InCompositeContext = defineContext<boolean>("Toolbar.Root", { fallback: false });
