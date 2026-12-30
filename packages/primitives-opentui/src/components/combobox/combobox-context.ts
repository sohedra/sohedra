// Combobox's contexts: defined here, and typed for the terminal. Core never reads a context.
// The contexts Combobox shares with other popups (the popup tree and its nodes, the portal) are the
// popup and portal jobs'.
import type {
	ComboboxChipStore,
	ComboboxGroupStore,
	ComboboxItemStore,
	ComboboxStore,
} from "@sohedra/primitives-core/combobox";
import type { OrderedItems } from "@sohedra/primitives-core/foundation/collection";
import { defineContext } from "@sohedra/primitives-core/foundation/kernel";
import type { PositionerStore } from "@sohedra/primitives-core/foundation/position";

import type { OpenTUITypes } from "../../foundation/kernel/index.js";
import type { ComboboxPortalView } from "./combobox-types.js";

/** The combobox a part sits in: Combobox.Root and Autocomplete.Root set its store. */
export const ComboboxRootContext = defineContext<ComboboxStore<OpenTUITypes>>("Combobox.Root");

/** The Positioner a part sits in: Combobox.Positioner sets its measured state. */
export const ComboboxPositionerContext =
	defineContext<PositionerStore<OpenTUITypes>>("Combobox.Positioner");

/** The item a part sits in: Combobox.Item sets its store. */
export const ComboboxItemContext = defineContext<ComboboxItemStore<OpenTUITypes>>("Combobox.Item");

/** The group a part sits in: Combobox.Group sets its label slot and items. */
export const ComboboxGroupContext = defineContext<ComboboxGroupStore>("Combobox.Group");

/** The Portal a part sits in: Combobox.Portal sets its store. */
export const ComboboxPortalContext = defineContext<ComboboxPortalView>("Combobox.Portal");

/** The chips of Combobox.Chips, in order. */
export const ComboboxChipsContext = defineContext<OrderedItems<OpenTUITypes>>("Combobox.Chips");

/** The chip a part sits in: Combobox.Chip sets its store. */
export const ComboboxChipContext = defineContext<ComboboxChipStore<OpenTUITypes>>("Combobox.Chip");
