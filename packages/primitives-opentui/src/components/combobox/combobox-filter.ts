import { createComboboxFilter } from "@sohedra/primitives-core/combobox";

import { useTextFilter } from "../../foundation/filter/index.js";
import type { ComboboxFilter, ComboboxFilterOptions } from "./combobox-types.js";

/**
 * Matches items against a query the way people search (`Combobox.useFilter`): ignoring case,
 * accents and punctuation by default. With a single `value`, a query equal to its label matches
 * every item, so the list shows everything while the input shows the selection.
 */
export function useComboboxFilter(options: ComboboxFilterOptions = {}): ComboboxFilter {
	const { multiple, value, ...collatorOptions } = options;
	return createComboboxFilter(useTextFilter(collatorOptions), { multiple, value });
}
