// The styling hooks a field-aware control shares with its field: the classes of its validity.
import type { FieldRootState } from "@sohedra/primitives-core/foundation/form";

import type { StateAttributesMapping } from "../kernel/index.js";

/** The classes of a field's state, which each field part and field-aware control renders. */
export const FieldStateClasses = {
	/** Present when the field is disabled. */
	disabled: "ui-disabled",
	/** Present when the field has been touched. */
	touched: "ui-touched",
	/** Present when the field's value has changed. */
	dirty: "ui-dirty",
	/** Present when the field is in a valid state. */
	valid: "ui-valid",
	/** Present when the field is in an invalid state. */
	invalid: "ui-invalid",
	/** Present when the field is filled. */
	filled: "ui-filled",
	/** Present when the field control is focused. */
	focused: "ui-focused",
} as const;

/** Field state → classes: validity is absent until validated, then valid or invalid. */
export const fieldValidityMapping: StateAttributesMapping<FieldRootState> = {
	valid(value): string | null {
		if (value === null) return null;
		return value ? FieldStateClasses.valid : FieldStateClasses.invalid;
	},
};
