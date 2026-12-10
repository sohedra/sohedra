// Combobox's contexts: defined here, on the web, and typed for the web. Core never reads a context.
// The contexts Combobox shares with other popups (the popup tree and its nodes, the portal) are the
// popup and portal jobs'.
import type {
	ComboboxChipStore,
	ComboboxGroupStore,
	ComboboxItemStore,
	ComboboxStore,
} from "@sohedra/primitives-core/combobox";
import type { CollectionStore } from "@sohedra/primitives-core/foundation/collection";
import { defineContext } from "@sohedra/primitives-core/foundation/kernel";
import type { PopupPortalStore } from "@sohedra/primitives-core/foundation/popup";
import type { PositionerStore } from "@sohedra/primitives-core/foundation/position";

import type { WebTypes } from "../../foundation/kernel/index.js";

/** A combobox's Portal, as its Positioner reads it. */
export type ComboboxPortalView = Pick<PopupPortalStore<WebTypes>, "keepMounted">;

/** The combobox a part sits in: Combobox.Root and Autocomplete.Root set its store. */
export const ComboboxRootContext = defineContext<ComboboxStore<WebTypes>>("Combobox.Root");

/** The Positioner a part sits in: Combobox.Positioner sets its measured state. */
export const ComboboxPositionerContext =
	defineContext<PositionerStore<WebTypes>>("Combobox.Positioner");

/** The item a part sits in: Combobox.Item sets its store. */
export const ComboboxItemContext = defineContext<ComboboxItemStore<WebTypes>>("Combobox.Item");

/** The group a part sits in: Combobox.Group sets its label slot and items. */
export const ComboboxGroupContext = defineContext<ComboboxGroupStore>("Combobox.Group");

/** The chips of Combobox.Chips, in document order. */
export const ComboboxChipsContext = defineContext<CollectionStore<WebTypes>>("Combobox.Chips");

/** The chip a part sits in: Combobox.Chip sets its store. */
export const ComboboxChipContext = defineContext<ComboboxChipStore<WebTypes>>("Combobox.Chip");

/** The Portal a part sits in: Combobox.Portal sets its store. */
export const ComboboxPortalContext = defineContext<ComboboxPortalView>("Combobox.Portal");

/** Present inside Combobox.Row: its items are grid cells. */
export const ComboboxRowContext = defineContext<true>("Combobox.Row");
