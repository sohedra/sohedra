// Where a pressable part sits: in a composite widget, whose items may take focus while disabled, and in a
// list's item, which hears it too.
import type { Renderable } from "@opentui/core";
import { defineContext } from "@sohedra/primitives-core/foundation/kernel";

import type { PressEvent } from "./button-types.js";

/** Whether a part sits in a composite widget; `false` outside one. */
export const InCompositeContext = defineContext<boolean>("Toolbar.Root", { fallback: false });

/** The list item around a part: a key that presses the part presses that too, as a click does. */
export const InItemContext = defineContext<{
	readonly box: Renderable | null;
	press(event: PressEvent): void;
} | null>("Menu.Item", { fallback: null });
