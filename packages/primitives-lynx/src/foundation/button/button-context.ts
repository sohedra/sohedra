// Where a pressable part sits: in a composite widget, whose items may take focus while disabled.
import { defineContext } from "@sohedra/primitives-core/foundation/kernel";

/** Whether a part sits in a composite widget; `false` outside one. */
export const InCompositeContext = defineContext<boolean>("Toolbar.Root", { fallback: false });
