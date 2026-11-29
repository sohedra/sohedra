// The styling hooks a field-aware control shares with its field: its validity's data attributes.
import type { FieldRootState } from "@sohedra/primitives-core/foundation/form";

import type { StateAttributesMapping } from "../kernel/index.js";

const VALID = { "data-valid": "" };
const INVALID = { "data-invalid": "" };

/** Field state → data attributes: validity is absent until validated, then valid or invalid. */
export const fieldValidityMapping: StateAttributesMapping<FieldRootState> = {
	valid(value): Record<string, string> | null {
		if (value === null) {
			return null;
		}
		return value ? VALID : INVALID;
	},
};
