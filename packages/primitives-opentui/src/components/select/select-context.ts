// Select's contexts: defined here, and typed for the terminal. Core never reads a context.
import { defineContext } from "@sohedra/primitives-core/foundation/kernel";
import type { PositionerStore } from "@sohedra/primitives-core/foundation/position";
import type { SelectItemStore, SelectStore } from "@sohedra/primitives-core/select";

import type { OpenTUITypes } from "../../foundation/kernel/index.js";

/** The select a part sits in: Select.Root sets its store. */
export const SelectRootContext = defineContext<SelectStore<OpenTUITypes>>("Select.Root");

/** The Positioner a part sits in: Select.Positioner sets its measured state. */
export const SelectPositionerContext =
	defineContext<PositionerStore<OpenTUITypes>>("Select.Positioner");

/** The item a part sits in: Select.Item sets its store. */
export const SelectItemContext = defineContext<SelectItemStore<OpenTUITypes>>("Select.Item");
