// Whether a pressable part sits in a composite widget: every composite root says so (Toolbar.Root,
// a ToggleGroup, NavigationMenu's lists, Tabs.List), and a button reads it to keep its keys to the
// widget's roving tab stop.
import { defineContext } from "@sohedra/primitives-core/foundation/kernel";

/** Whether a part sits in a composite widget; `false` outside one. */
export const InCompositeContext = defineContext<boolean>("Toolbar.Root", { fallback: false });
