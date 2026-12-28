// Where a pressable part sits: in a composite widget, whose items may take focus while disabled, and in
// a label, which leaves a press on it alone.
import { defineContext } from "@sohedra/primitives-core/foundation/kernel";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

/** Whether a part sits in a composite widget; `false` outside one. */
export const InCompositeContext = defineContext<boolean>("Toolbar.Root", { fallback: false });

/** The pressable parts in the label around a part, which Field.Label holds; `null` outside one. */
export const InLabelContext = defineContext<Set<OpenTUIElement> | null>("Field.Label", {
	fallback: null,
});
