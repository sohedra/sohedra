// Select's contexts: defined here, and typed for the terminal. Core never reads a context.
import { defineContext } from "@sohedra/primitives-core/foundation/kernel";
import type { PositionerStore } from "@sohedra/primitives-core/foundation/position";
import type {
	SelectFilterProviderView,
	SelectItemStore,
	SelectStore,
} from "@sohedra/primitives-core/select";

import type { OpenTUITypes } from "../../foundation/kernel/index.js";

/** The select a part sits in: Select.Root sets its store. */
export const SelectRootContext = defineContext<SelectStore<OpenTUITypes>>("Select.Root");

/** The Positioner a part sits in: Select.Positioner sets its measured state. */
export const SelectPositionerContext =
	defineContext<PositionerStore<OpenTUITypes>>("Select.Positioner");

/** The item a part sits in: Select.Item sets its store. */
export const SelectItemContext = defineContext<SelectItemStore<OpenTUITypes>>("Select.Item");

/**
 * The Select.FilterProvider directly around a Root: the provider sets its props and query binding,
 * and the Root it wraps takes them and sets `null`, so a select nested inside stays plain.
 */
export const SelectFilterProviderContext =
	defineContext<SelectFilterProviderView<OpenTUITypes> | null>("Select.FilterProvider", {
		fallback: null,
	});

/** The group an item sits in, which hides once a filter leaves none of its items: Select.Group sets it. */
export const SelectGroupContext = defineContext<object>("Select.Group");
